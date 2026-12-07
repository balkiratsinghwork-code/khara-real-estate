import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import type { Media } from "@/lib/domain";

export function Artwork({media,priority=false,sizes="(max-width: 700px) 100vw, 50vw",className=""}:{media:Media;priority?:boolean;sizes?:string;className?:string}) {
  if (!media.url) return null;
  return <Image src={media.url} alt={media.alt} fill preload={priority} sizes={sizes} className={className}
    unoptimized={!media.url.startsWith("/images/")} />;
}
export function Brand({name="Khara Real Estate",logo="",href="/",className=""}:{name?:string;logo?:string;href?:string;className?:string}) {
  const defaults = name.toLowerCase()==="khara real estate";
  return <Link href={href} className={`brand ${className}`} aria-label={name}>
    <Image src={logo||"/mark.svg"} alt="" width={42} height={42} unoptimized />
    <span>{defaults?<><strong>KHARA</strong><small>REAL ESTATE</small></>:<strong>{name}</strong>}</span>
  </Link>;
}
export function Eyebrow({children}:{children:ReactNode}) {
  return <p className="eyebrow"><span />{children}</p>;
}
export function TextLink({href,children,className=""}:{href:string;children:ReactNode;className?:string}) {
  return <Link href={href} className={`text-link ${className}`}>{children}<ArrowRight size={16} aria-hidden="true" /></Link>;
}
export function Breadcrumb({items}:{items:{label:string;href?:string}[]}) {
  return <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link>{items.map((item,i)=><span key={item.label+i}><ChevronRight size={13} aria-hidden="true"/>{item.href?<Link href={item.href}>{item.label}</Link>:<span aria-current="page">{item.label}</span>}</span>)}</nav>;
}
export function EmptyState({title,children,href,label}:{title:string;children:ReactNode;href?:string;label?:string}) {
  return <div className="empty-state"><h2>{title}</h2><p>{children}</p>{href&&<TextLink href={href}>{label||"Explore properties"}</TextLink>}</div>;
}
export function PageIntro({label,title,description,children}:{label:string;title:string;description?:string;children?:ReactNode}) {
  return <section className="page-intro"><div className="shell">{children}<Eyebrow>{label}</Eyebrow><h1>{title}</h1>{description&&<p className="page-intro-copy">{description}</p>}</div></section>;
}
