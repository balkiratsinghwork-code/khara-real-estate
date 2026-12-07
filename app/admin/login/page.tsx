import { redirect } from "next/navigation";
import { administratorIdentity, currentAdmin } from "@/lib/supabase";
import { getSettings } from "@/lib/data";
import { AuthForm } from "@/components/auth-form";
import { Artwork, Brand, Eyebrow } from "@/components/ui";
export const metadata={title:"Administration Portal",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function Page() {
  const [admin,s]=await Promise.all([currentAdmin(),getSettings()]);
  if(admin)redirect("/admin");
  if(await administratorIdentity())redirect("/admin/verify");
  return <main className="admin-login auth-layout"><div className="auth-image"><Artwork media={{url:"/images/hero.webp",alt:"Luxury villa at dusk"}} priority/><div><Brand name={s.name} logo={s.logo}/><Eyebrow>PRIVATE ADMINISTRATION</Eyebrow><h2>{s.tagline}</h2></div></div><AuthForm mode="admin"/></main>;
}
