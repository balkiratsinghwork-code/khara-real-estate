"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, Building2, CalendarDays, ChevronDown, FileText, Images, Inbox, LayoutDashboard, MapPin, Menu, MessageSquare, Plus, Settings, Shield, Tags, Users, X } from "lucide-react";
import { logout } from "@/app/auth-actions";
import { Brand } from "./ui";
const pages=[
  ["","Overview",LayoutDashboard],["properties","Properties",Building2],["properties/new","Add property",Plus],
  ["categories","Categories",Tags],["locations","Locations",MapPin],["inquiries","Property inquiries",Inbox],["messages","Contact messages",MessageSquare],
  ["visits","Visits",CalendarDays],["users","Customers",Users],["media","Media library",Images],["content","Website content",FileText],["blog","Journal",BookOpen],
  ["analytics","Analytics",Activity],["settings","Settings",Settings],["email-settings","Email settings",Inbox],["security","Security",Shield],
] as const;
export function AdminShell({children,name,unread={inquiries:0,messages:0}}:{children:React.ReactNode;name:string;unread?:{inquiries:number;messages:number}}) {
  const path=usePathname();
  const [open,setOpen]=useState(false);
  const [compact,setCompact]=useState(false);
  const [dark,setDark]=useState(false);
  return <div className={`admin-shell ${compact?"admin-compact":""} ${dark?"admin-dark":""}`}>
    <aside className={`admin-sidebar ${open?"open":""}`}><div className="admin-brand"><Brand href="/admin"/><button className="icon-link admin-close" aria-label="Close admin menu" onClick={()=>setOpen(false)}><X size={19}/></button></div>
      <nav aria-label="Administration">{pages.map(([slug,label,Icon])=>{
        const href=slug?`/admin/${slug}`:"/admin";
        const active=path===href||(slug==="properties"&&path.endsWith("/edit"));
        const count=slug==="inquiries"?unread.inquiries:slug==="messages"?unread.messages:0;
        return <Link key={slug} href={href} aria-current={active?"page":undefined} title={label} onClick={()=>setOpen(false)}><Icon size={16}/><span>{label}</span>{count>0&&<b>{count}</b>}</Link>;
      })}</nav>
    </aside>
    <div className="admin-workspace"><header className="admin-topbar"><div><button className="icon-link" type="button" aria-label="Toggle admin navigation" onClick={()=>{if(window.innerWidth<900)setOpen(!open);else setCompact(!compact);}}><Menu size={20}/></button><span>Khara Real Estate / Administration</span></div><div>
      <button className="admin-theme" aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?"Light mode":"Dark mode"}</button>
      <details className="admin-profile"><summary>{name}<ChevronDown size={15}/></summary><div><Link href="/">View public site</Link><form action={logout}><input type="hidden" name="from" value="admin"/><button type="submit">Log out</button></form></div></details></div>
    </header><main className="admin-main">{children}</main></div>
  </div>;
}
