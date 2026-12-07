import Link from "next/link";
import { redirect } from "next/navigation";
import { administratorIdentity, currentAdmin } from "@/lib/supabase";
import { MfaCode } from "@/components/mfa";
import { Artwork, Brand, Eyebrow } from "@/components/ui";
import { logout } from "@/app/auth-actions";

export const metadata={title:"Administrator Verification",robots:{index:false,follow:false}};
export default async function Page(){
  const admin=await administratorIdentity();
  if(!admin)redirect("/admin/login");
  if(await currentAdmin())redirect("/admin");
  const list=await admin.db.auth.mfa.listFactors();
  const factor=list.data?.totp[0];
  return <main className="admin-login auth-layout"><div className="auth-image"><Artwork media={{url:"/images/hero.webp",alt:"Luxury villa at dusk"}} priority/><div><Brand/><Eyebrow>PRIVATE ADMINISTRATION</Eyebrow><h2>Secure sign-in.</h2></div></div>
    <div className="auth-content"><h1>Verify your sign-in.</h1><p>Open your authenticator app and enter the current six-digit code.</p>
      {factor?<MfaCode factor={factor.id}/>:<p role="alert">The authenticator is temporarily unavailable. Try signing in again.</p>}
      <form action={logout} className="admin-inline"><input name="from" type="hidden" value="admin"/><button className="btn btn-ghost">Sign out</button><Link href="/forgot-password" className="btn btn-ghost">Password recovery</Link></form>
    </div></main>;
}
