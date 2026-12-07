import Link from "next/link";
import { ArrowUpRight, Camera, BriefcaseBusiness, Globe, MessageCircle } from "lucide-react";
import type { Category, Location, Settings } from "@/lib/domain";
import { whatsappLink } from "@/lib/domain";
import { Brand } from "./ui";
export function Footer({settings,categories,locations}:{settings:Settings;categories:Category[];locations:Location[]}) {
  const socials=[[settings.instagram,Camera,"Instagram"],[settings.facebook,Globe,"Facebook"],[settings.linkedin,BriefcaseBusiness,"LinkedIn"]] as const;
  const whatsapp=whatsappLink(settings.whatsapp,`Hello ${settings.name}, I would like to speak with your team.`);
  return <footer className="footer"><div className="shell">
    <div className="footer-grid">
      <div><Brand name={settings.name} logo={settings.logo}/><p>{settings.footerText}</p><div className="socials">{socials.map(([url,Icon,label])=>url&&<a key={label} href={url} aria-label={label} target="_blank" rel="noreferrer"><Icon size={16}/></a>)}</div></div>
      <div><h2>Explore</h2><Link href="/properties">All properties</Link><Link href="/buy">Buy</Link><Link href="/rent">Rent</Link><Link href="/commercial">Commercial</Link><Link href="/blog">Journal</Link></div>
      <div><h2>Property types</h2>{categories.slice(0,5).map(c=><Link key={c.slug} href={`/properties?category=${c.slug}`}>{c.name}</Link>)}</div>
      <div><h2>Locations</h2>{locations.slice(0,5).map(l=><Link key={l.slug} href={`/locations/${l.slug}`}>{l.name}</Link>)}</div>
      <div><h2>Get in touch</h2>{settings.email&&<a href={`mailto:${settings.email}`}>{settings.email}</a>}{settings.phone&&<a href={`tel:${settings.phone}`}>{settings.phone}</a>}{settings.address&&<p>{settings.address}</p>}{settings.hours&&<p>{settings.hours}</p>}<Link href="/contact" className="footer-contact">Contact our team <ArrowUpRight size={15}/></Link></div>
    </div>
    <div className="footer-wordmark" aria-hidden="true">{settings.name}</div>
    <div className="footer-bottom"><p>© {new Date().getFullYear()} {settings.name}</p><div><Link href="/privacy-policy">Privacy policy</Link><Link href="/terms">Terms and conditions</Link></div></div>
  </div>{whatsapp&&<a href={whatsapp} className="floating-whatsapp icon-link" aria-label="Chat on WhatsApp" target="_blank" rel="noreferrer"><MessageCircle size={23}/></a>}</footer>;
}
