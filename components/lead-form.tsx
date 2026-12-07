"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import type { LeadKind } from "@/lib/domain";
import { contactTypes, indiaToday, inquiryTypes } from "@/lib/domain";
import type { ActionResult } from "@/lib/validation";

export type Prefill = {name?:string;email?:string;phone?:string};
export function LeadForm({kind,property,prefill={}}:{kind:LeadKind;property?:{id:string;title:string;reference:string;rent:boolean};prefill?:Prefill}) {
  const key=useRef<string|null>(null);
  const [pending,setPending]=useState(false);
  const [result,setResult]=useState<ActionResult>({});
  const [date,setDate]=useState("");
  if(result.reference)return <div className="form-success" role="status">
    <div className="success-glyph"><Check size={24}/></div><h3>{kind==="visit"?"Visit requested":"Request received"}</h3>
    <p>We’ve saved your request. Keep this reference for follow-up.</p><strong>{result.reference}</strong>
    {kind==="visit"&&<p>Your visit is awaiting confirmation from our team.</p>}
    <button className="text-button" onClick={()=>{key.current=null;setResult({});}}>Send another request</button>
  </div>;
  return <form className="form-grid lead-form" onSubmit={async e=>{
    e.preventDefault();
    if(pending)return;
    setPending(true);setResult({});
    const form=new FormData(e.currentTarget);
    key.current??=crypto.randomUUID();
    try {
      const response=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        ...Object.fromEntries(form),key:key.current,kind,property_id:property?.id,
      })});
      setResult(await response.json());
    } catch {setResult({error:"The connection was interrupted. Please try again."});}
    finally {setPending(false);}
  }}>
    {property&&<p className="form-property full"><strong>{property.title}</strong><span>{property.reference}</span></p>}
    <label>Full name<input name="name" autoComplete="name" placeholder="Your name" minLength={2} maxLength={120} defaultValue={prefill.name} required/></label>
    <label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@example.com" maxLength={254} defaultValue={prefill.email} required/></label>
    <label>Phone number<input type="tel" name="phone" autoComplete="tel" placeholder="+91" minLength={8} maxLength={24} defaultValue={prefill.phone} required/></label>
    {kind==="contact"&&<label>Subject<input name="subject" placeholder="How can we help?" minLength={2} maxLength={120} required/></label>}
    {kind!=="visit"&&<label className={kind==="contact"?"full":""}>Inquiry category<select name="category" defaultValue={kind==="inquiry"?(property?.rent?inquiryTypes[1]:inquiryTypes[0]):contactTypes[0]} required>
      {(kind==="inquiry"?inquiryTypes:contactTypes).map(type=><option key={type}>{type}</option>)}
    </select></label>}
    {kind==="inquiry"&&<>
      <label>Estimated budget <small>(optional)</small><input name="budget" placeholder="e.g. ₹2 Cr" maxLength={80}/></label>
      <label>Preferred contact <small>(optional)</small><select name="method"><option value="">Any method</option><option>Email</option><option>Phone</option><option>WhatsApp</option></select></label>
      <label className="full">Preferred contact time <small>(optional)</small><input name="preferred" placeholder="e.g. Weekdays after 5 pm" maxLength={120}/></label>
    </>}
    {kind==="visit"&&<>
      <label>Number of visitors<input name="visitors" type="number" min={1} max={15} defaultValue={1} required/></label>
      <label>Preferred date<input name="date" type="date" min={indiaToday()} value={date} onChange={e=>setDate(e.target.value)} required/></label>
      <label>Preferred time (IST)<input name="time" type="time" required/></label>
    </>}
    <label className="full">Message {kind==="visit"&&<small>(optional)</small>}<textarea name="message" rows={4} minLength={kind==="visit"?0:10} maxLength={4000} required={kind!=="visit"} placeholder="Tell us a little about what you’re looking for."/></label>
    <label className="honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off"/></label>
    <label className="check-label full"><input type="checkbox" name="consent" required/> <span>I agree to the <Link href="/privacy-policy">privacy policy</Link> and consent to being contacted about this request.</span></label>
    {result.error&&<p className="form-alert full" role="alert">{result.error}</p>}
    <div className="full"><button className="btn btn-dark" type="submit" disabled={pending}>{pending?"Sending…":kind==="contact"?"Send Message":kind==="visit"?"Request a Visit":"Send Inquiry"}<ArrowRight size={17}/></button></div>
  </form>;
}
export function RequestPanel({property,prefill,initial,children}:{property:{id:string;title:string;reference:string;rent:boolean};prefill:Prefill;initial?:string;children:React.ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [kind,setKind]=useState<LeadKind>(initial==="visit"?"visit":"inquiry");
  const open=(next:LeadKind)=>{setKind(next);dialog.current?.showModal();};
  return <>
    <button className="btn btn-gold full-btn" onClick={()=>open("inquiry")}>{property.rent?"Send rental inquiry":"I’m Interested"}<ArrowRight size={17}/></button>
    <button className="btn btn-outline full-btn" onClick={()=>open("visit")}>Schedule a Visit</button>
    {children}
    {initial&&<div className="inline-inquiry"><h3>{initial==="visit"?"Request a visit":"Send an inquiry"}</h3><LeadForm kind={kind} property={property} prefill={prefill}/></div>}
    <div className="mobile-property-bar"><button className="btn btn-gold" onClick={()=>open("inquiry")}>Send Inquiry</button><button className="btn btn-ghost" onClick={()=>open("visit")}>Schedule Visit</button></div>
    <dialog className="request-dialog" ref={dialog} aria-label={kind==="visit"?"Schedule a visit":"Send property inquiry"}>
      <div className="dialog-head"><h2>{kind==="visit"?"Schedule a visit":"Send an inquiry"}</h2><button className="icon-link" aria-label="Close form" onClick={()=>dialog.current?.close()}><X size={24}/></button></div>
      <LeadForm key={kind} kind={kind} property={property} prefill={prefill}/>
    </dialog>
  </>;
}
