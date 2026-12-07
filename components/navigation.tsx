"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Heart, Menu, Search, UserRound, X } from "lucide-react";
import type { Settings } from "@/lib/domain";
import { logout } from "@/app/auth-actions";
import { Brand } from "./ui";
import { useSelections } from "./selections";

const nav = [["Home","/"],["Buy","/buy"],["Rent","/rent"],["Commercial","/commercial"],["Locations","/locations"],["About Us","/about"],["Contact Us","/contact"]];
const accountNav = [["My Account","/account"],["Saved Properties","/account/wishlist"],["My Inquiries","/account/inquiries"],["Scheduled Visits","/account/visits"],["Settings","/account/settings"]];
export function Navigation({settings,signedIn}:{settings:Settings;signedIn:boolean}) {
  const path = usePathname();
  const [scrolled,setScrolled] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const {saved} = useSelections();
  useEffect(()=>{
    const onScroll=()=>setScrolled(window.scrollY>28);
    onScroll();
    window.addEventListener("scroll",onScroll,{passive:true});
    return ()=>window.removeEventListener("scroll",onScroll);
  },[]);
  useEffect(()=>{
    dialog.current?.close();
    if(menu.current) menu.current.open=false;
  },[path]);
  return <header className={`site-header ${path==="/"&&!scrolled?"over-hero":"solid"}`}>
    <div className="nav-shell">
      <Brand name={settings.name} logo={settings.logo}/>
      <nav aria-label="Main navigation" className="desktop-nav">{nav.map(([text,href])=><Link href={href} key={href} aria-current={path===href?"page":undefined}>{text}</Link>)}</nav>
      <div className="nav-actions">
        <Link href="/properties#catalog-search" className="icon-link nav-search" aria-label="Search properties"><Search size={18}/></Link>
        <Link href="/wishlist" className="icon-link nav-wishlist" aria-label={`Wishlist${saved.length ? `, ${saved.length} saved` : ""}`}><Heart size={18}/>{saved.length>0&&<span className="count-dot"/>}</Link>
        <details className="account-menu" ref={menu}>
          <summary className="icon-link" aria-label="Customer account"><UserRound size={18}/></summary>
          <div className="account-popover">{(signedIn?accountNav:[["Log in","/login"],["Create account","/signup"]]).map(([text,href])=><Link href={href} key={href}>{text}</Link>)}{signedIn&&<form action={logout}><button type="submit">Log out</button></form>}</div>
        </details>
        <Link className="btn btn-gold nav-cta" href="/properties">Explore Properties <ArrowRight size={15}/></Link>
        <button className="icon-link mobile-menu-button" onClick={()=>dialog.current?.showModal()} aria-label="Open navigation"><Menu size={24}/></button>
      </div>
    </div>
    <dialog ref={dialog} className="mobile-drawer" aria-label="Main navigation">
      <div className="drawer-top"><Brand name={settings.name} logo={settings.logo}/><button className="icon-link" aria-label="Close navigation" onClick={()=>dialog.current?.close()}><X/></button></div>
      <nav aria-label="Mobile navigation">{nav.map(([text,href])=><Link href={href} key={href} onClick={()=>dialog.current?.close()}>{text}<ArrowRight size={17}/></Link>)}</nav>
      <div className="drawer-bottom"><Link href="/wishlist">Wishlist</Link><Link href={signedIn?"/account":"/login"}>{signedIn?"My account":"Log in"}</Link>{!signedIn&&<Link href="/signup">Create account</Link>}</div>
    </dialog>
  </header>;
}
