import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarDays, Heart, Inbox, Settings, UserRound } from "lucide-react";
import { requireCustomer } from "@/lib/supabase";
import { dayLabel, indiaToday } from "@/lib/domain";
import type { Lead } from "@/lib/domain";
import { ActionForm } from "@/components/action-form";
import { Artwork, Breadcrumb, EmptyState, PageIntro } from "@/components/ui";
import { PropertySelections } from "@/components/property-selections";
import { PropertyCard } from "@/components/property-card";
import { propertySet } from "@/lib/data";
import { changePassword, deletionRequest, requestVisitChange, updateProfile } from "@/app/account-actions";
import { logout } from "@/app/auth-actions";
export const metadata={title:"My Account",robots:{index:false,follow:false}};
const links=[["","Overview",UserRound],["wishlist","Wishlist",Heart],["inquiries","My inquiries",Inbox],["visits","My visits",CalendarDays],["settings","Settings",Settings]] as const;
function Record({lead,visit}:{lead:Lead;visit:boolean}) {
  return <article className="account-record"><div className="record-top"><span>{lead.reference} · {dayLabel(lead.created_at)}</span><strong className="status-tag">{lead.status}</strong></div>
    <h3>{lead.property_snapshot.title||lead.subject||lead.category}</h3>
    {visit?<p>Requested {String(lead.details.date||"")} at {String(lead.details.time||"")} IST{lead.details.confirmed_date&&` · Appointment: ${lead.details.confirmed_date} at ${lead.details.confirmed_time} IST`}</p>:<p className="prose-text">{lead.message}</p>}
    {lead.property_snapshot.slug&&<Link href={`/properties/${lead.property_snapshot.slug}`} className="text-link">View property <ArrowUpRight size={14}/></Link>}
    {visit&&["New","Confirmed","Rescheduled"].includes(lead.status)&&<details className="visit-change"><summary>Request a change</summary>
      <ActionForm action={requestVisitChange} label="Request reschedule" className="form-grid"><input type="hidden" name="id" value={lead.id}/><input type="hidden" name="operation" value="reschedule"/><label>New date<input name="date" type="date" min={indiaToday()} required/></label><label>New time (IST)<input name="time" type="time" required/></label></ActionForm>
      <ActionForm action={requestVisitChange} label="Request cancellation" style="btn-outline" confirm="Request cancellation of this visit?"><input type="hidden" name="id" value={lead.id}/><input type="hidden" name="operation" value="cancel"/></ActionForm>
    </details>}
  </article>;
}
export default async function Account({params}:{params:Promise<{section?:string[]}>}) {
  const parts=(await params).section??[];
  const section=parts[0]||"";
  const current=links.find(([slug])=>slug===section);
  if(!current||parts.length>1)notFound();
  const user=await requireCustomer(section?`/account/${section}`:"/account");
  const {profile,db,id}=user;
  const leads=section==="inquiries"||section==="visits"?((await db.from("leads").select("*").eq("user_id",id).eq("kind",section==="visits"?"visit":"inquiry").order("created_at",{ascending:false})).data??[]) as Lead[]:[];
  const counts=section===""?await Promise.all([
    db.from("wishlists").select("property_id",{head:true,count:"exact"}).eq("user_id",id),
    db.from("leads").select("id",{head:true,count:"exact"}).eq("kind","inquiry").eq("user_id",id),
    db.from("leads").select("id",{head:true,count:"exact"}).eq("kind","visit").eq("user_id",id).in("status",["New","Confirmed","Rescheduled"]),
  ]):[];
  const recentRows=section===""?await db.from("recently_viewed").select("property_id").eq("user_id",id).order("viewed_at",{ascending:false}).limit(6):null;
  const recent=recentRows?.data?await propertySet(recentRows.data.map(item=>item.property_id)):[];

  return <><PageIntro title={section?current[1]:`Welcome, ${profile.name.split(" ")[0]||"there"}.`} label="Your account"><Breadcrumb items={[{label:"My account",href:section?"/account":undefined},...(section?[{label:current[1]}]:[])]}/></PageIntro>
    <div className="shell account-layout"><aside className="account-sidebar">{profile.avatar&&<div className="account-identity"><div><Artwork media={{url:profile.avatar,alt:""}} sizes="40px"/></div><strong>{profile.name}</strong></div>}<nav aria-label="Account navigation">{links.map(([slug,label,Icon])=><Link key={slug} aria-current={section===slug?"page":undefined} href={slug?`/account/${slug}`:"/account"}><Icon size={17}/>{label}</Link>)}</nav><form action={logout}><button className="btn btn-outline">Log out</button></form></aside>
    <section className="account-main">
      {section===""&&<><div className="account-metrics">{links.slice(1,4).map(([slug,label,Icon],i)=><Link href={`/account/${slug}`} key={slug}><Icon size={18}/><strong>{counts[i]?.count??0}</strong><span>{label}</span></Link>)}</div>{recent.length?<><h2>Recently viewed</h2><div className="property-grid">{recent.slice(0,3).map(p=><PropertyCard key={p.id} property={p}/>)}</div></>:<PropertySelections mode="recent"/>}</>}
      {section==="wishlist"&&<PropertySelections mode="wishlist"/>}
      {(section==="inquiries"||section==="visits")&&(leads.length?leads.map(lead=><Record key={lead.id} lead={lead} visit={section==="visits"}/>):<EmptyState title={section==="visits"?"No visits requested":"No property inquiries"} href="/properties">Your requests will appear here after you submit them.</EmptyState>)}
      {section==="settings"&&<div className="settings-panels"><div className="account-record"><h2>Profile details</h2><ActionForm className="form-grid" action={updateProfile} label="Save profile">
        <label>Full name<input name="name" defaultValue={profile.name} required/></label><label>Phone number<input name="phone" type="tel" defaultValue={profile.phone}/></label><label className="full">Profile picture URL<input name="avatar" defaultValue={profile.avatar} placeholder="https://"/></label><label className="check-label full"><input type="checkbox" name="notifications" defaultChecked={profile.notifications}/> Allow optional account notifications</label>
      </ActionForm></div><div className="account-record"><h2>Change password</h2><ActionForm action={changePassword} label="Change password" className="form-grid"><label className="full">Current password<input name="current" type="password" autoComplete="current-password" required/></label><label>New password<input name="password" type="password" autoComplete="new-password" minLength={10} required/></label><label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" minLength={10} required/></label></ActionForm></div>
      <div className="account-record"><h2>Account deletion</h2>{profile.deletion_requested?<p>Your request has been recorded.</p>:<ActionForm action={deletionRequest} label="Request deletion" className="form-grid" style="btn-outline"><label className="full">Type DELETE to request account deletion<input name="confirmation" required/></label></ActionForm>}</div></div>}
    </section></div></>;
}
