"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { GitCompareArrows, Heart, X } from "lucide-react";
import { usePathname } from "next/navigation";

type Choices = {saved:string[];compare:string[];toggleSave:(id:string)=>void;toggleCompare:(id:string)=>void;notify:(msg:string)=>void};
const Context = createContext<Choices>({saved:[],compare:[],toggleSave:()=>{},toggleCompare:()=>{},notify:()=>{}});
export const useSelections = ()=>useContext(Context);
const getLocal = (key:string):string[]=>{
  try {const value:unknown=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value.filter((id):id is string=>typeof id==="string"):[];}
  catch {return [];}
};
const putLocal = (key:string,list:string[])=>{try {localStorage.setItem(key,JSON.stringify(list));}catch {/* Storage can be disabled. */}};
export function SelectionProvider({signedIn,serverSaved,children}:{signedIn:boolean;serverSaved:string[];children:ReactNode}) {
  const [saved,setSaved]=useState(serverSaved);
  const [compare,setCompare]=useState<string[]>([]);
  const [toast,setToast]=useState("");
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const busy=useRef(new Set<string>());
  const pathname=usePathname();
  const notify=(msg:string)=>{
    setToast(msg);
    if(timer.current) clearTimeout(timer.current);
    timer.current=setTimeout(()=>setToast(""),3500);
  };
  useEffect(()=>{
    const guest=getLocal("khara-guest-wishlist").slice(0,60);
    const comparison=getLocal("khara-compare").slice(0,4);
    const id=setTimeout(()=>{
      setCompare(comparison);
      if(!signedIn) {setSaved(guest);return;}
      setSaved(serverSaved);
      if(guest.length) fetch("/api/selection",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"merge",ids:guest})}).then(async r=>{
        if(r.ok){setSaved(current=>[...new Set([...current,...guest])]);putLocal("khara-guest-wishlist",[]);}
      }).catch(()=>{});
    },0);
    return ()=>clearTimeout(id);
  },[signedIn,serverSaved]);
  function toggleSave(id:string) {
    if(busy.current.has(id)) return;
    const nextValue=!saved.includes(id);
    if(!signedIn && nextValue && saved.length>=60){notify("Your guest wishlist can hold up to 60 properties.");return;}
    const next=nextValue?[...saved,id]:saved.filter(x=>x!==id);
    setSaved(next);
    if(!signedIn){putLocal("khara-guest-wishlist",next);notify(nextValue?"Added to your wishlist.":"Removed from your wishlist.");return;}
    busy.current.add(id);
    fetch("/api/selection",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"toggle",id,saved:nextValue})})
      .then(r=>{if(!r.ok)throw new Error();notify(nextValue?"Added to your wishlist.":"Removed from your wishlist.");})
      .catch(()=>{setSaved(current=>nextValue?current.filter(x=>x!==id):[...current,id]);notify("Your wishlist could not be updated.");})
      .finally(()=>busy.current.delete(id));
  }
  function toggleCompare(id:string) {
    const includes=compare.includes(id);
    if(!includes && compare.length>=4){notify("You can compare up to four properties.");return;}
    const next=includes?compare.filter(x=>x!==id):[...compare,id];
    setCompare(next);putLocal("khara-compare",next);
    if(!includes)notify("Added to your comparison.");
  }
  return <Context.Provider value={{saved,compare,toggleSave,toggleCompare,notify}}>{children}
    {compare.length>0&&pathname!=="/compare"&&<aside className="compare-float"><Link href="/compare">Compare properties <span>{compare.length}</span></Link><button type="button" aria-label="Clear comparison" onClick={()=>{setCompare([]);putLocal("khara-compare",[]);}}><X size={16}/></button></aside>}
    <div role="status" className={toast?"toast visible":"toast"}>{toast}</div>
  </Context.Provider>;
}
export function SaveButton({id,text=false}:{id:string;text?:boolean}) {
  const {saved,toggleSave}=useSelections();
  const active=saved.includes(id);
  return <button type="button" aria-label={active?"Remove saved property":"Save property"} aria-pressed={active} className={`${text?"btn btn-outline":"card-icon"} ${active?"selected":""}`} onClick={()=>toggleSave(id)}>
    <Heart size={17} fill={active?"currentColor":"none"}/>{text&&(active?"Saved":"Save property")}
  </button>;
}
export function CompareButton({id,text=false}:{id:string;text?:boolean}) {
  const {compare,toggleCompare}=useSelections();
  const active=compare.includes(id);
  return <button type="button" aria-label={active?"Remove from comparison":"Add to comparison"} aria-pressed={active} className={`${text?"btn btn-outline":"card-icon"} ${active?"selected":""}`} onClick={()=>toggleCompare(id)}>
    <GitCompareArrows size={17}/>{text&&(active?"Comparing":"Compare")}
  </button>;
}
