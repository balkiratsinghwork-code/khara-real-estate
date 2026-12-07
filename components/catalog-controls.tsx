"use client";
import { useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
export function MobileFilters({children}:{children:React.ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null);
  return <div className="mobile-filters">
    <button type="button" className="btn btn-outline" onClick={()=>dialog.current?.showModal()}><SlidersHorizontal size={16}/> Filters</button>
    <dialog className="filter-dialog" ref={dialog} aria-label="Property filters"><div className="filter-dialog-head"><h2>Filter properties</h2><button type="button" className="icon-link" onClick={()=>dialog.current?.close()} aria-label="Close filters"><X/></button></div>{children}</dialog>
  </div>;
}

export function CatalogMap({places,apiKey}:{places:{title:string;location:string}[];apiKey:string}){
  const [active,setActive]=useState(0);
  const current=places[active]??places[0];
  if(!current)return null;
  return <section className="catalog-map" aria-label="Property locations">
    <label>View property on map<select value={active} onChange={event=>setActive(Number(event.target.value))}>
      {places.map((place,index)=><option key={place.title+index} value={index}>{place.title}</option>)}
    </select></label>
    <div className="map-results"><iframe title={`Map for ${current.title}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
      src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(current.location)}`}/></div>
  </section>;
}
