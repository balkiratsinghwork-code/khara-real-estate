import { notFound, redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Artwork, Eyebrow } from "@/components/ui";
import { safeInternal } from "@/lib/domain";
import { currentUser } from "@/lib/supabase";
const modes={login:"login",signup:"signup","forgot-password":"forgot","reset-password":"reset"} as const;
export async function generateMetadata({params}:{params:Promise<{authMode:string}>}) {
  const key=(await params).authMode;
  return {title:key==="signup"?"Create Account":key==="login"?"Customer Login":"Password Recovery",robots:{index:false,follow:false}};
}
export default async function Page({params,searchParams}:{params:Promise<{authMode:string}>;searchParams:Promise<{next?:string;error?:string}>}) {
  const [route,query,user]=await Promise.all([params,searchParams,currentUser()]);
  if(!Object.hasOwn(modes,route.authMode))notFound();
  const mode=modes[route.authMode as keyof typeof modes];
  const next=safeInternal(query.next??null);
  if(user&&(mode==="login"||mode==="signup"))redirect(next);
  const error=query.error==="link"?"This link has expired or was opened in a different browser. Request a new link.":query.error==="oauth"?"Google sign-in could not be started.":undefined;
  return <section className="auth-layout"><div className="auth-image"><Artwork media={{url:"/images/pool.webp",alt:"Contemporary home and pool at twilight"}} priority/><div><Eyebrow>KHARA REAL ESTATE</Eyebrow><h2>A better address awaits.</h2></div></div><AuthForm mode={mode} next={next} error={error} google={process.env.GOOGLE_AUTH_ENABLED==="true"}/></section>;
}
