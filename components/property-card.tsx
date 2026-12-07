"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bath, BedDouble, ChevronLeft, ChevronRight, MapPin, MoveDiagonal } from "lucide-react";
import { areaLabel, cover, isInquirable, listedPrice, listingPlace } from "@/lib/domain";
import type { Property } from "@/lib/domain";
import { Artwork } from "./ui";
import { CompareButton, SaveButton } from "./selections";
export function PropertyCard({property:p,category}:{property:Property;category?:string}) {
  const [slide,setSlide]=useState(0);
  const image=p.images[slide]??cover(p);
  const href=`/properties/${p.slug}`;
  return <article className="property-card">
    <div className="card-media">
      <Link href={href} aria-label={`View ${p.title}`}><Artwork media={image} sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"/></Link>
      <div className="card-flags"><span>{p.listing_type==="rent"?"For rent":"For sale"}</span>{p.featured&&<span className="flag-featured">Featured</span>}</div>
      <div className="card-buttons"><SaveButton id={p.id}/><CompareButton id={p.id}/></div>
      {p.images.length>1&&<div className="card-slides"><button type="button" aria-label="Previous image" onClick={()=>setSlide((slide+p.images.length-1)%p.images.length)}><ChevronLeft size={17}/></button><button type="button" aria-label="Next image" onClick={()=>setSlide((slide+1)%p.images.length)}><ChevronRight size={17}/></button></div>}
    </div>
    <div className="card-content">
      <div className="card-price-row"><strong>{listedPrice(p)}</strong><span className="availability"><i/>{p.availability}</span></div>
      <h3><Link href={href}>{p.title}</Link></h3>
      <p className="card-place"><MapPin size={14}/>{listingPlace(p)}</p>
      <div className="card-facts">{p.bedrooms!=null&&<span><BedDouble size={16}/>{p.bedrooms} Beds</span>}{p.bathrooms!=null&&<span><Bath size={16}/>{p.bathrooms} Baths</span>}<span><MoveDiagonal size={16}/>{areaLabel(p.area,p.area_unit)}</span></div>
      <div className="card-end"><span>{category||p.category.replaceAll("-"," ")}{p.demo&&" · Demo"}</span><Link href={href}>View Details <ArrowUpRight size={15}/></Link></div>
      {isInquirable(p)&&<Link href={href+"?request=inquiry#inquire"} className="card-inquiry">Send inquiry</Link>}
    </div>
  </article>;
}
