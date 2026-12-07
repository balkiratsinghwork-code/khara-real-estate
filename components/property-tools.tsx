"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Share2, X } from "lucide-react";
import type { Media } from "@/lib/domain";
import { emi, rupees } from "@/lib/domain";
import { Artwork } from "./ui";
import { useSelections } from "./selections";
export function Gallery({images,title}:{images:Media[];title:string}) {
  const [index,setIndex]=useState(0);
  const touch=useRef<number|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const count=images.length;
  const go=(offset:number)=>setIndex(i=>(i+offset+count)%count);
  const galleryMedia=(large:boolean)=><div className={large?"gallery-large":"gallery-main"}
    onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{if(touch.current!==null && Math.abs(touch.current-e.changedTouches[0].clientX)>38)go(touch.current>e.changedTouches[0].clientX?1:-1);touch.current=null;}}>
    <Artwork media={images[index]} priority={!large&&index===0} sizes={large?"(max-width: 1200px) 96vw, 1172px":"(max-width: 740px) 90vw, 69vw"}/>
    {!large&&<button type="button" className="gallery-expand" onClick={()=>dialog.current?.showModal()}><Expand size={17}/> View gallery</button>}
    {count>1&&<><button type="button" className="gallery-prev" aria-label="Previous gallery image" onClick={()=>go(-1)}><ChevronLeft/></button><button type="button" className="gallery-next" aria-label="Next gallery image" onClick={()=>go(1)}><ChevronRight/></button><span className="gallery-counter">{index+1} / {count}</span></>}
  </div>;
  return <div>{galleryMedia(false)}{count>1&&<div className="gallery-thumbs">{images.map((image,i)=><button type="button" key={i} aria-label={`View image ${i+1}`} aria-pressed={i===index} onClick={()=>setIndex(i)}><Artwork media={image} sizes="140px"/></button>)}</div>}
    <dialog ref={dialog} aria-label={`${title} photo gallery`} className="gallery-dialog" onKeyDown={e=>{if(e.key==="ArrowLeft")go(-1);if(e.key==="ArrowRight")go(1);}}>
      <button type="button" className="gallery-close" aria-label="Close gallery" onClick={()=>dialog.current?.close()}><X/></button>{galleryMedia(true)}
    </dialog>
  </div>;
}
export function Share({title}:{title:string}) {
  const {notify}=useSelections();
  return <button className="btn btn-outline" onClick={async()=>{
    try {if(navigator.share)await navigator.share({title,url:location.href});else{await navigator.clipboard.writeText(location.href);notify("Property link copied.");}}catch {}
  }}><Share2 size={17}/> Share</button>;
}
export function RecordView({id}:{id:string}) {
  useEffect(()=>{
    try {
      const key="khara-recent";
      const stored:unknown=JSON.parse(localStorage.getItem(key)||"[]");
      const prior=Array.isArray(stored)?stored.filter(x=>typeof x==="string"&&x!==id):[];
      localStorage.setItem(key,JSON.stringify([id,...prior].slice(0,12)));
      const visited="khara-view-"+id;
      if(sessionStorage.getItem(visited))return;
      sessionStorage.setItem(visited,"1");
    } catch {}
    void fetch("/api/activity",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})}).catch(()=>{});
  },[id]);
  return null;
}
export function EmiCalculator({price}:{price:number}) {
  const [value,setValue]=useState(price);
  const [down,setDown]=useState(Math.round(price*0.2));
  const [rate,setRate]=useState(8.5);
  const [years,setYears]=useState(20);
  const principal=Math.max(0,value-down);
  const result=emi(principal,rate,years);
  const angle=result.total?Math.round((principal/result.total)*360):0;
  const inputs=[
    {title:"Property value",value,set:setValue,min:0,max:Math.max(100000000,price*2),step:10000},
    {title:"Down payment",value:down,set:setDown,min:0,max:Math.max(value,1),step:1000},
    {title:"Annual interest (%)",value:rate,set:setRate,min:0,max:30,step:0.1},
    {title:"Loan tenure (years)",value:years,set:setYears,min:1,max:40,step:1},
  ];
  return <div className="emi">
    <div className="emi-fields">{inputs.map(input=><label key={input.title}>{input.title}<input type="number" value={input.value} min={input.min} max={input.max} step="any" onChange={e=>input.set(Math.max(input.min,Math.min(input.max,Number(e.target.value)||0)))}/><input type="range" aria-label={`${input.title} slider`} value={input.value} min={input.min} max={input.max} step={input.step} onChange={e=>input.set(Number(e.target.value))}/></label>)}<label>Loan amount<input type="number" value={principal} min={0} max={value} onChange={e=>setDown(value-Math.max(0,Math.min(value,Number(e.target.value)||0)))}/></label></div>
    <div className="emi-results" aria-live="polite"><div className="emi-donut" style={{background:`conic-gradient(var(--gold) 0deg ${angle}deg, var(--dark) ${angle}deg 360deg)`}}><div><span>Monthly EMI</span><strong>{rupees(result.monthly)}</strong></div></div>
      <dl><div><dt>Principal</dt><dd>{rupees(principal)}</dd></div><div><dt>Total interest</dt><dd>{rupees(result.interest)}</dd></div><div><dt>Total repayment</dt><dd>{rupees(result.total)}</dd></div></dl><p>Estimates only. Confirm all rates and charges with your lender.</p>
    </div>
  </div>;
}
