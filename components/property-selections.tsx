"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { areaLabel, cover, isInquirable, listedPrice, listingPlace, rupees } from "@/lib/domain";
import type { Property } from "@/lib/domain";
import { Artwork, EmptyState } from "./ui";
import { PropertyCard } from "./property-card";
import { useSelections } from "./selections";
export function PropertySelections({mode,exclude}:{mode:"wishlist"|"compare"|"recent";exclude?:string}) {
  const {saved,compare,toggleCompare}=useSelections();
  const [recent,setRecent]=useState<string[]>([]);
  useEffect(()=>{
    if(mode!=="recent")return;
    const task=setTimeout(()=>{
      try {const next:unknown=JSON.parse(localStorage.getItem("khara-recent")||"[]");if(Array.isArray(next))setRecent(next.filter(item=>typeof item==="string"&&item!==exclude));}catch {}
    },0);
    return ()=>clearTimeout(task);
  },[mode,exclude]);
  const ids=(mode==="wishlist"?saved:mode==="compare"?compare:recent).slice(0,mode==="recent"?3:60);
  const query=new URLSearchParams(ids.map(id=>["id",id])).toString();
  const [result,setResult]=useState<{query:string;properties:Property[];error?:boolean}>({query:"",properties:[]});
  useEffect(()=>{
    if(!query)return;
    const controller=new AbortController();
    fetch("/api/selection?"+query,{signal:controller.signal}).then(async r=>{
      if(!r.ok)throw new Error();
      setResult({query,properties:await r.json()});
    }).catch(()=>{if(!controller.signal.aborted)setResult({query,properties:[],error:true});});
    return ()=>controller.abort();
  },[query]);
  if(mode==="recent"&&(!query||!result.properties.length))return null;
  if(query&&result.query!==query)return <div className="skeleton selection-skeleton" role="status" aria-label="Loading properties"/>;
  const properties=query?result.properties:[];
  if(result.error&&query===result.query)return <EmptyState title="Selection unavailable" href="/properties">Please try again in a moment.</EmptyState>;
  if(!properties.length)return <EmptyState title={mode==="wishlist"?"Your wishlist is empty":"Choose properties to compare"} href="/properties">{mode==="wishlist"?"Save properties as you browse to find them here.":"Use the compare button on up to four properties to see them side by side."}</EmptyState>;
  if(mode!=="compare")return <>{mode==="recent"&&<h2>Recently viewed</h2>}<div className="property-grid">{properties.map(p=><PropertyCard key={p.id} property={p}/>)}</div></>;
  const rows: [string,(property:Property)=>React.ReactNode][]=[
    ["Price",listedPrice],["Location",listingPlace],["Property type",p=>p.category.replaceAll("-"," ")],["Area",p=>areaLabel(p.area,p.area_unit)],
    ["Price per sq ft",p=>p.area_sqft?rupees(p.price/p.area_sqft)+(p.listing_type==="rent"?" / mo":""):"—"],
    ["Bedrooms",p=>p.bedrooms??"—"],["Bathrooms",p=>p.bathrooms??"—"],["Parking",p=>p.parking??"—"],["Furnishing",p=>p.furnishing||"—"],
    ["Amenities",p=>p.amenities.join(", ")||"—"],["Construction",p=>p.construction||"—"],["Availability",p=>p.availability],
  ];
  return <div className="table-scroll compare-table"><table><thead><tr><th scope="col">Property details</th>{properties.map(p=><th scope="col" key={p.id}><div className="compare-img"><Artwork media={cover(p)} sizes="300px"/><button aria-label={`Remove ${p.title}`} onClick={()=>toggleCompare(p.id)}><X size={16}/></button></div><Link href={`/properties/${p.slug}`}>{p.title}</Link></th>)}</tr></thead>
  <tbody>{rows.map(([label,value])=><tr key={label}><th scope="row">{label}</th>{properties.map(p=><td key={p.id}>{value(p)}</td>)}</tr>)}<tr><th scope="row">Inquire</th>{properties.map(p=><td key={p.id}>{isInquirable(p)&&<Link className="btn btn-dark" href={`/properties/${p.slug}?request=inquiry#inquire`}>Send inquiry</Link>}</td>)}</tr></tbody></table></div>;
}
