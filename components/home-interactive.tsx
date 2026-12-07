"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight, ArrowUpRight, BedDouble, Building2, ChevronDown, ChevronLeft, ChevronRight, IndianRupee, MapPin, Pause, Play, Search } from "lucide-react";
import type { Category, Location, Property, Settings, Testimonial } from "@/lib/domain";
import { listedPrice, listingPlace, safeUrl } from "@/lib/domain";
import { Artwork, Eyebrow } from "./ui";

export function Hero({settings,spotlights}:{settings:Settings;spotlights:Property[]}) {
  const slides=settings.heroImages.split("\n").map(x=>x.trim()).filter(x=>x&&safeUrl(x)).slice(0,6);
  const images=slides.length?slides:["/images/hero.webp"];
  const [slide,setSlide]=useState(0);
  const [paused,setPaused]=useState(false);
  const [first,...rest]=settings.heroHeadline.split("\n");
  useEffect(()=>{
    if(paused||images.length<2||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const interval=setInterval(()=>setSlide(current=>(current+1)%images.length),10000);
    return ()=>clearInterval(interval);
  },[images.length,paused,slide]);
  const spotlight=spotlights[slide%Math.max(1,spotlights.length)];
  return <section className="hero" aria-label="Featured collection">
    {images.map((url,i)=><div key={url+i} className={`hero-image ${slide===i?"active":""}`} aria-hidden={slide!==i}>
      <Artwork media={{url,alt:i===0?"Contemporary villa and reflecting pool at dusk":"Contemporary property architecture"}} priority={i===0} sizes="100vw" />
    </div>)}
    <div className="hero-shade"/>
    <div className="shell hero-inner">
      <div className="hero-copy">
        <Eyebrow>{settings.heroLabel}</Eyebrow>
        <h1>{first}{rest.length>0&&<> <em>{rest.join(" ")}</em></>}</h1>
        <p className="hero-description">{settings.heroDescription}</p>
        <div className="hero-actions"><Link href="/properties" className="btn btn-gold">{settings.heroPrimary}<ArrowRight size={17}/></Link><Link href="/contact" className="btn btn-ghost">{settings.heroSecondary}<ArrowUpRight size={15}/></Link></div>
      </div>
      <div className="hero-meta">
        <a href="#property-search" aria-label="Scroll to property search" className="hero-scroll"><span><ArrowDown size={15}/></span>SCROLL TO EXPLORE</a>
        {images.length>1&&<div className="hero-pagination" aria-label="Hero slides"><button type="button" className="pause-slide" aria-label={paused?"Play hero slideshow":"Pause hero slideshow"} aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?<Play size={12}/>:<Pause size={12}/>}</button>{images.map((_,i)=><button type="button" className={i===slide?"active":""} key={i} aria-label={`Show slide ${i+1}`} aria-pressed={i===slide} onClick={()=>{setSlide(i);setPaused(true);}}/>)}</div>}
        {spotlight&&<Link href={`/properties/${spotlight.slug}`} className="spotlight"><span className="spotlight-text"><small>FEATURED RESIDENCE</small><strong>{spotlight.title}</strong><span>{listingPlace(spotlight)} <i/> {listedPrice(spotlight)}</span></span><span className="spotlight-icon"><ArrowUpRight size={17}/></span></Link>}
      </div>
    </div>
  </section>;
}
const budgets=[["1000000","₹10 Lakh"],["2500000","₹25 Lakh"],["5000000","₹50 Lakh"],["10000000","₹1 Crore"],["20000000","₹2 Crore"],["35000000","₹3.5 Crore"],["50000000","₹5 Crore"],["100000000","₹10 Crore"]];
const rentals=[["25000","₹25,000"],["50000","₹50,000"],["100000","₹1 Lakh"],["200000","₹2 Lakh"],["500000","₹5 Lakh"]];
export function QuickSearch({categories,locations}:{categories:Category[];locations:Location[]}) {
  const [mode,setMode]=useState("buy");
  const router=useRouter();
  const searchFields=[
    {label:"Location",name:"location",hint:"Any location",icon:MapPin,options:locations.map(l=>[l.slug,l.name])},
    {label:"Property Type",name:"category",hint:"Any type",icon:Building2,options:categories.map(c=>[c.slug,c.name])},
    {label:"Min. Budget",name:"minPrice",hint:"No minimum",icon:IndianRupee,options:mode==="rent"?rentals:budgets},
    {label:"Max. Budget",name:"maxPrice",hint:"No maximum",icon:IndianRupee,options:mode==="rent"?rentals:budgets},
    {label:"Bedrooms",name:"beds",hint:"Any",icon:BedDouble,options:[1,2,3,4,5].map(n=>[String(n),`${n}+`])},
  ];
  return <section id="property-search" className="shell quick-search" aria-label="Find a property">
    <div className="search-tabs" aria-label="Listing type">{[["buy","Buy"],["rent","Rent"],["commercial","Commercial"]].map(([value,label])=><button key={value} type="button" onClick={()=>setMode(value)} className={mode===value?"active":""} aria-pressed={mode===value}>{label}</button>)}</div>
    <form className="quick-fields" action="/properties" onSubmit={e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget);
      const query=new URLSearchParams();
      if(mode==="commercial")query.set("sector","commercial");else query.set("type",mode);
      for(const [key,value] of fields)if(value)query.set(key,String(value));
      router.push("/properties?"+query.toString());
    }}>
      {searchFields.filter(field=>mode!=="commercial"||field.name!=="beds").map(({label,name,hint,icon:Icon,options})=><label key={name}>
        <span>{label}</span><div className="quick-select"><Icon size={16} aria-hidden="true"/><select name={name} key={mode+name} defaultValue=""><option value="">{hint}</option>{options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><ChevronDown size={13} aria-hidden="true"/></div>
      </label>)}
      <button className="btn btn-dark" type="submit"><Search size={16}/>Search Properties</button>
    </form>
  </section>;
}
export function Testimonials({items}:{items:Testimonial[]}) {
  const [active,setActive]=useState(0);
  const item=items[active];
  if(!item)return null;
  return <section className="section-spacing testimonials"><div className="shell">
    <Eyebrow>Client experiences</Eyebrow>
    <blockquote>“{item.quote}”</blockquote><p>{item.name}{item.attribution&&` · ${item.attribution}`}</p>
    {items.length>1&&<div className="slide-controls"><button aria-label="Previous testimonial" onClick={()=>setActive((active+items.length-1)%items.length)}><ChevronLeft size={18}/></button><button aria-label="Next testimonial" onClick={()=>setActive((active+1)%items.length)}><ChevronRight size={18}/></button></div>}
  </div></section>;
}
export function Reveal({children,className=""}:{children:React.ReactNode;className?:string}) {
  const box=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!box.current||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const node=box.current;
    if(node.getBoundingClientRect().top<=window.innerHeight)return;
    node.dataset.reveal="pending";
    const observer=new IntersectionObserver(entries=>{if(entries[0]?.isIntersecting){node.dataset.reveal="ready";observer.disconnect();}},{threshold:0.08});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[]);
  return <div className={className} ref={box}>{children}</div>;
}
