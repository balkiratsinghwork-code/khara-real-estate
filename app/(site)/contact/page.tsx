import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSettings } from "@/lib/data";
import { currentUser } from "@/lib/supabase";
import { whatsappLink } from "@/lib/domain";
import { Artwork, Breadcrumb, Eyebrow } from "@/components/ui";
import { LeadForm } from "@/components/lead-form";
export const metadata={title:"Contact Us",alternates:{canonical:"/contact"}};
export default async function Page() {
  const [s,user]=await Promise.all([getSettings(),currentUser()]);
  const wa=whatsappLink(s.whatsapp,`Hello ${s.name}, I would like to speak with your team.`);
  return <section className="shell contact-page">
    <Breadcrumb items={[{label:"Contact us"}]}/>
    <div className="contact-grid"><div className="contact-intro"><Eyebrow>CONTACT OUR TEAM</Eyebrow><h1>{s.contactTitle}</h1><p>{s.contactBody}</p>
      <div className="contact-options">{s.email&&<a href={`mailto:${s.email}`}><Mail size={18}/>{s.email}</a>}{s.phone&&<a href={`tel:${s.phone}`}><Phone size={18}/>{s.phone}</a>}{wa&&<a href={wa} target="_blank" rel="noreferrer"><MessageCircle size={18}/>WhatsApp</a>}{s.address&&<p><MapPin size={18}/>{s.address}</p>}{s.hours&&<p><Clock size={18}/>{s.hours}</p>}{s.map&&<a href={s.map} target="_blank" rel="noreferrer"><ArrowUpRight size={18}/>Open map</a>}
      {[["Instagram",s.instagram],["Facebook",s.facebook],["LinkedIn",s.linkedin]].map(([name,url])=>url&&<a key={name} href={url} target="_blank" rel="noreferrer">{name}<ArrowUpRight size={15}/></a>)}</div>
      <div className="contact-image"><Artwork media={{url:s.contactImage,alt:"Luxury home entrance surrounded by trees"}}/></div>
    </div><div className="contact-box"><h2>Send us a message</h2><LeadForm kind="contact" prefill={{name:user?.profile.name,email:user?.email,phone:user?.profile.phone}}/></div></div>
  </section>;
}
