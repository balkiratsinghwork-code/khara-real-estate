import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { emailCommand, manageCustomer, manageLead, mediaCommand, savePost, saveTaxonomy, saveTestimonial, saveWebsite } from "@/app/admin-actions";
import { getSettings, param, queryString } from "@/lib/data";
import type { Params } from "@/lib/data";
import { blogCategories, contactStatuses, dayLabel, indiaToday, inquiryStatuses, publication, titleCase, visitStatuses, whatsappLink } from "@/lib/domain";
import type { Category, Lead, LeadKind, Location, Outbox, Post, Profile, Settings, Testimonial } from "@/lib/domain";
import { ownerEmail } from "@/lib/email";
import type { MediaRecord } from "@/lib/media";
import { requireAdmin, service } from "@/lib/supabase";
import { MfaSettings } from "./mfa";
import { uuid } from "@/lib/validation";
import { ActionForm } from "./action-form";
import { Checkbox, Field } from "./admin-property";
import { UploadMedia } from "./admin-media";
import { Artwork, EmptyState } from "./ui";

export function AdminHeading({title,kicker,children,action}:{title:string;kicker?:string;children?:React.ReactNode;action?:React.ReactNode}) {
  return <div className="admin-heading"><div>{kicker&&<p className="admin-kicker">{kicker}</p>}<h1>{title}</h1>{children}</div>{action}</div>;
}
export async function Overview({analytics=false}:{analytics?:boolean}) {
  const db=service();
  const propertyCount=(filter?:[string,string|boolean])=>{
    const q=db.from("properties").select("id",{head:true,count:"exact"});
    return filter?q.eq(...filter):q;
  };
  const checks=[
    ["Total properties",propertyCount()],["Published",propertyCount(["publication","published"])],["Drafts",propertyCount(["publication","draft"])],
    ["Available",propertyCount(["availability","Available"])],["Sold",propertyCount(["availability","Sold"])],["Rented",propertyCount(["availability","Rented"])],
    ["Featured",propertyCount(["featured",true])],["Registered accounts",db.from("profiles").select("id",{head:true,count:"exact"})],
    ["Property inquiries",db.from("leads").select("id",{head:true,count:"exact"}).eq("kind","inquiry")],
    ["Unread inquiries",db.from("leads").select("id",{head:true,count:"exact"}).eq("kind","inquiry").is("read_at",null)],
    ["Unread messages",db.from("leads").select("id",{head:true,count:"exact"}).eq("kind","contact").is("read_at",null)],
    ["Visit requests",db.from("leads").select("id",{head:true,count:"exact"}).eq("kind","visit")],
    ["Property views",db.from("property_view_events").select("id",{head:true,count:"exact"})],
  ] as const;
  const [metrics,recent,distribution,daily]=await Promise.all([
    Promise.all(checks.map(async([label,query])=>({label,count:(await query).count??0}))),
    db.from("leads").select("id,reference,kind,name,subject,property_snapshot,status,created_at").order("created_at",{ascending:false}).limit(8),
    db.rpc("catalog_category_stats"),db.rpc("inquiry_trend"),
  ]);
  const category=(distribution.data??[]) as {slug:string;count:number}[];
  const leadTrend=(daily.data??[]) as {day:string;count:number}[];
  const max=Math.max(1,...leadTrend.map(row=>row.count));
  return <>
    <AdminHeading title={analytics?"Analytics":"Portfolio overview"} kicker="KHARA REAL ESTATE" action={!analytics&&<Link className="btn btn-gold" href="/admin/properties/new"><Plus size={16}/> Add property</Link>}>
      <p>{analytics?"Published inventory and the last 14 days of property inquiries.":"Manage listings, customer requests and the public website."}</p>
    </AdminHeading>
    <div className="admin-metrics">{metrics.map(m=><div key={m.label}><span>{m.label}</span><strong>{m.count}</strong></div>)}</div>
    <div className="admin-dashboard-grid">
      <section className="admin-panel"><h2>Property inquiries</h2><p>Last 14 days</p><div className="bar-chart" role="img" aria-label={leadTrend.map(r=>r.day+": "+r.count).join(", ")||"No inquiries recorded"}>
        {leadTrend.map(row=><div key={row.day} title={`${row.day}: ${row.count}`}><span>{row.count}</span><i style={{height:`${Math.max(2,row.count/max*90)}%`}}/><small>{row.day.slice(-2)}</small></div>)}</div>
      </section>
      <section className="admin-panel"><h2>Published by category</h2><ul className="distribution">{category.map(c=><li key={c.slug}><span>{c.slug.replaceAll("-"," ")}</span><strong>{c.count}</strong></li>)}</ul></section>
    </div>
    <section className="admin-panel"><h2>Recent requests</h2>{recent.data?.length?<div className="table-scroll"><table className="admin-table"><thead><tr>{["Reference","Type","Customer","Status","Received"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {recent.data.map(row=><tr key={row.id}><td><Link href={`/admin/${row.kind==="inquiry"?"inquiries":row.kind==="contact"?"messages":"visits"}?record=${row.id}`}>{row.reference}</Link></td><td>{titleCase(row.kind)}</td><td>{row.name}</td><td>{row.status}</td><td>{dayLabel(row.created_at)}</td></tr>)}
    </tbody></table></div>:<p>No requests have been received.</p>}</section>
  </>;
}
const leadSections={inquiry:["Property inquiries","inquiries"],contact:["Contact messages","messages"],visit:["Property visits","visits"]};
const statusOptions={inquiry:inquiryStatuses,contact:contactStatuses,visit:visitStatuses};
function LeadInputs({lead,operation}:{lead:Lead;operation:string}){return <><input type="hidden" name="id" value={lead.id}/><input type="hidden" name="operation" value={operation}/></>;}
function Retry({id}:{id:string}){return <ActionForm action={emailCommand} label="Retry" style="btn-outline"><input type="hidden" name="command" value="retry"/><input type="hidden" name="id" value={id}/></ActionForm>;}
async function LeadDetail({lead}:{lead:Lead}) {
  const db=service();
  const [notes,emails]=await Promise.all([
    db.from("internal_notes").select("id,body,created_at").eq("lead_id",lead.id).order("created_at",{ascending:false}),
    db.from("email_outbox").select("*").eq("lead_id",lead.id).order("created_at",{ascending:false}),
  ]);
  const whatsApp=whatsappLink(lead.phone,`Hello ${lead.name}, I’m contacting you about ${lead.reference}.`);
  return <div className="admin-lead-detail">
    <section className="admin-panel"><p className="admin-kicker">{lead.reference} · {dayLabel(lead.created_at)}</p><h2>{lead.property_snapshot.title||lead.subject||"Property visit"}</h2><p><strong>{lead.name}</strong> · <a href={`mailto:${lead.email}`}>{lead.email}</a> · <a href={`tel:${lead.phone}`}>{lead.phone}</a></p><p>{lead.category}</p><p className="prose-text">{lead.message}</p>
      {Object.keys(lead.details).length>0&&<dl className="spec-grid">{Object.entries(lead.details).filter(([,value])=>value!=="").map(([key,value])=><div key={key}><dt>{titleCase(key.replaceAll("_"," "))}</dt><dd>{value}</dd></div>)}</dl>}
      <div className="admin-inline"><ActionForm action={manageLead} label={lead.read_at?"Mark unread":"Mark read"} style="btn-outline"><LeadInputs lead={lead} operation={lead.read_at?"unread":"read"}/></ActionForm>{whatsApp&&<a href={whatsApp} className="btn btn-outline" target="_blank" rel="noreferrer">Open WhatsApp</a>}<a className="btn btn-outline" href={`/api/admin/export?kind=${lead.kind}&id=${lead.id}`}>Export record</a></div>
    </section>
    <section className="admin-panel"><h2>Update status</h2><ActionForm action={manageLead} label="Save status" className="form-grid"><LeadInputs lead={lead} operation="status"/>
      <Field name="status" label="Status" value={lead.status} options={[...statusOptions[lead.kind]]} wide/>
      {lead.kind==="visit"&&<><label>Appointment date<input name="date" type="date" min={indiaToday()} defaultValue={String(lead.details.confirmed_date||lead.details.date||"")}/></label><label>Appointment time (IST)<input name="time" type="time" defaultValue={String(lead.details.confirmed_time||lead.details.time||"")}/></label></>}
    </ActionForm></section>
    <section className="admin-panel"><h2>Private notes</h2><ActionForm className="form-grid" action={manageLead} label="Add note"><LeadInputs lead={lead} operation="note"/><Field label="Internal note" name="note" rows={3} wide required/></ActionForm>
      <ul className="note-list">{notes.data?.map(note=><li key={note.id}><small>{dayLabel(note.created_at)}</small><p>{note.body}</p></li>)}</ul></section>
    <section className="admin-panel"><h2>Reply by email</h2><ActionForm className="form-grid" action={manageLead} label="Queue reply"><LeadInputs lead={lead} operation="reply"/><Field label="Email reply" name="note" rows={4} wide required/></ActionForm></section>
    <section className="admin-panel full"><h2>Communication history</h2><div className="table-scroll"><table className="admin-table"><thead><tr>{["Notification","Recipient","State","Attempts","Date","Action"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {(emails.data as Outbox[]??[]).map(item=><tr key={item.id}><td>{titleCase(item.variant.replaceAll("-"," "))}</td><td>{item.recipient||"Owner notification address"}</td><td>{titleCase(item.status)}{item.failure&&<small>{item.failure}</small>}</td><td>{item.attempts}</td><td>{dayLabel(item.created_at)}</td><td>{["failed","pending","unconfigured"].includes(item.status)&&<Retry id={item.id}/>}</td></tr>)}
    </tbody></table></div></section>
  </div>;
}
export async function Inbox({kind,params}:{kind:LeadKind;params:Params}) {
  const [title,section]=leadSections[kind];
  const db=service(), record=param(params,"record"), search=param(params,"q"), status=param(params,"status"), customer=param(params,"customer");
  const path="/admin/"+section;
  const page=Math.max(1,Math.min(500,Math.trunc(Number(param(params,"page"))||1)));
  const size=18;
  if(uuid.safeParse(record).success){
    const {data}=await db.from("leads").select("*").eq("id",record).eq("kind",kind).maybeSingle();
    if(data)return <><AdminHeading title={titleCase(kind)+" "+data.reference} kicker={title.toUpperCase()} action={<Link className="btn btn-outline" href={path}>Back to inbox</Link>}/><LeadDetail lead={data as Lead}/></>;
  }
  let q=db.from("leads").select("*",{count:"exact"}).eq("kind",kind).order("created_at",{ascending:false}).range((page-1)*size,page*size-1);
  if(status==="unread")q=q.is("read_at",null);else if(status)q=q.eq("status",status);
  if(uuid.safeParse(customer).success)q=q.eq("user_id",customer);
  const text=search.replace(/[^\p{L}\p{N}@. _-]/gu,"");
  if(text)q=q.or(`name.ilike.%${text}%,email.ilike.%${text}%,reference.ilike.%${text}%`);
  const result=await q;
  return <><AdminHeading title={title} kicker="CUSTOMER REQUESTS" action={<a className="btn btn-outline" href={`/api/admin/export?kind=${kind}`}>Export CSV <ArrowUpRight size={15}/></a>}><p>{result.count??0} records</p></AdminHeading>
    <form className="admin-filter" action={path}><Field label="Search" name="q" value={search} placeholder="Name, email or reference"/><Field label="Status" name="status" value={status} options={[["","All statuses"],["unread","Unread"],...statusOptions[kind].map(s=>[s,s] as [string,string])]}/><button className="btn btn-dark" type="submit">Filter</button></form>
    {result.data?.length?<div className="table-scroll"><table className="admin-table"><thead><tr>{["Reference","Customer","Topic","Status","Received",""].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {(result.data as Lead[]).map(row=><tr key={row.id}><td><Link href={`${path}?record=${row.id}`}>{row.reference}</Link>{!row.read_at&&<small>Unread</small>}</td><td>{row.name}<small>{row.email}</small></td><td>{row.property_snapshot.title||row.subject||row.category}</td><td><span className="status-tag">{row.status}</span></td><td>{dayLabel(row.created_at)}</td><td><Link href={`${path}?record=${row.id}`}>Open <ArrowUpRight size={13}/></Link></td></tr>)}
    </tbody></table></div>:<EmptyState title="No matching requests" href={path} label="Clear filters">New requests appear here after customers submit them.</EmptyState>}
    <div className="pagination">{page>1&&<Link href={path+queryString(params,{page:String(page-1)})}>Previous</Link>}<span>Page {page}</span>{(result.count??0)>page*size&&<Link href={path+queryString(params,{page:String(page+1)})}>Next</Link>}</div>
  </>;
}
export async function Taxonomy({table}:{table:"locations"|"categories"}) {
  const db=service();
  const {data}=await db.from(table).select("*").order("position").order("name");
  const form=(item?:Category|Location)=><ActionForm action={saveTaxonomy.bind(null,table)} label={item?"Save changes":"Add "+(table==="locations"?"location":"category")} className="form-grid">
    <input type="hidden" name="prior" value={item?.slug||""}/>
    <Field label="Name" name="name" value={item?.name} required/><Field label="URL slug" name="slug" value={item?.slug}/><Field label="Image URL" name="image" value={item?.image}/><Field label="Display order" name="position" type="number" value={item?.position??0}/>
    {table==="locations"&&<><Field label="State or territory" name="state" required value={(item as Location|undefined)?.state}/><Field label="Location introduction" name="description" rows={2} wide value={(item as Location|undefined)?.description}/></>}
    <Checkbox name="active" label="Visible on the public website" checked={item?.active??true}/>
  </ActionForm>;
  return <><AdminHeading title={titleCase(table)} kicker="INVENTORY MANAGEMENT"/><section className="admin-panel"><h2>{table==="locations"?"Add a location":"Add a category"}</h2>{form()}</section><div className="admin-accordions">{(data??[]).map(item=><details key={item.slug}><summary>{item.name} <span>{item.active?"Visible":"Hidden"}</span></summary>{form(item)}</details>)}</div></>;
}
const globalFields: [keyof Settings,string,number?][]=[["name","Business name"],["tagline","Tagline"],["logo","Logo URL"],["favicon","Favicon URL"],["accent","Brand accent color"],["email","Business email"],["phone","Phone with country code"],["whatsapp","WhatsApp number with country code"],["address","Office address",2],["hours","Business hours"],["map","Office map link"],["instagram","Instagram URL"],["facebook","Facebook URL"],["linkedin","LinkedIn URL"],["footerText","Footer introduction",2]];
const contentFields:[string,[keyof Settings,string,number?][]][]=[
  ["Hero",[["heroLabel","Hero label"],["heroHeadline","Hero headline (one line per row)",2],["heroDescription","Introduction",3],["heroImages","Slideshow image URLs (one per line)",3],["heroPrimary","Primary button label"],["heroSecondary","Secondary button label"]]],
  ["Homepage collections",[["featuredTitle","Featured title",2],["categoriesTitle","Categories title"],["locationsTitle","Locations title"],["stats","Business achievements (one value | label per line)",3],["finalTitle","Closing headline"],["finalImage","Closing image URL"]]],
  ["About us",[["aboutTitle","Headline",2],["aboutImage","Image URL"],["aboutBody","Homepage introduction",3],["aboutPageBody","About page copy",5]]],
  ["Contact page",[["contactTitle","Contact headline"],["contactBody","Contact introduction",3],["contactImage","Contact image URL"]]],
  ["Legal pages",[["privacy","Privacy policy",5],["terms","Terms and conditions",5]]],
];
export async function Website({global=false}:{global?:boolean}) {
  const db=service();
  const [s,assets,quotes]=await Promise.all([getSettings(),db.from("media_library").select("id,name").like("mime","image/%").order("created_at",{ascending:false}).limit(100),
    global?Promise.resolve({data:[]}):db.from("testimonials").select("*").order("position")]);
  const testimonials=(quotes.data??[]) as Testimonial[];
  const fields=(items:[keyof Settings,string,number?][])=>items.map(([name,label,rows])=><Field key={name} label={label} name={name} value={s[name]} wide={Boolean(rows)} rows={rows}
    list={["logo","favicon","aboutImage","contactImage","finalImage"].includes(name)?"cms-images":undefined}/>);
  const testimonialForm=(item?:Testimonial)=><ActionForm action={saveTestimonial} label={item?"Update testimonial":"Add testimonial"} className="form-grid">
    <input name="id" type="hidden" value={item?.id||""}/><Field label="Customer name" name="name" value={item?.name} required/><Field label="Attribution" name="attribution" value={item?.attribution}/><Field label="Approved quote" name="quote" rows={3} wide value={item?.quote} required/><Checkbox name="published" label="Publish testimonial" checked={item?.published}/>
  </ActionForm>;
  return <><AdminHeading title={global?"Business settings":"Website content"} kicker="PUBLIC WEBSITE"><p>{global?"Manage brand identity, contact information and social links.":"Edit the homepage and other public content."}</p></AdminHeading>
    <datalist id="cms-images">{(assets.data??[]).map(asset=><option key={asset.id} value={`/api/media/${asset.id}`}>{asset.name}</option>)}</datalist>
    {global?<section className="admin-panel"><h2>Brand and contact details</h2><ActionForm className="form-grid" action={saveWebsite} label="Save business settings">{fields(globalFields)}</ActionForm></section>:
    <>{contentFields.map(([title,items])=><section key={title} className="admin-panel"><h2>{title}</h2><ActionForm className="form-grid" action={saveWebsite} label={`Save ${title.toLowerCase()}`}>{fields(items)}</ActionForm></section>)}
    <section className="admin-panel"><h2>Testimonials</h2>{testimonialForm()}{testimonials.map(item=><details key={item.id} className="management-details"><summary>{item.name} · {item.published?"Published":"Draft"}</summary>{testimonialForm(item)}</details>)}</section></>}
  </>;
}
export async function JournalManager() {
  const db=service();
  const [{data},assets]=await Promise.all([db.from("blog_posts").select("*").order("updated_at",{ascending:false}).limit(100),
    db.from("media_library").select("id,name").like("mime","image/%").order("created_at",{ascending:false}).limit(100)]);
  const form=(post?:Post)=><ActionForm action={savePost} label={post?"Save article":"Create article"} className="form-grid">
    <input type="hidden" name="prior" value={post?.slug||""}/>
    <Field label="Article title" name="title" value={post?.title} required/><Field label="Author" name="author" value={post?.author} required/>
    <Field label="Category" name="category" options={[...blogCategories]} value={post?.category}/><Field label="Slug" name="slug" value={post?.slug}/>
    <Field label="Cover image URL" name="image" value={post?.image} list="journal-images"/><Field label="Publication status" name="publication" options={publication.map(x=>[x,titleCase(x)])} value={post?.publication||"draft"}/>
    <Field label="Summary" name="summary" value={post?.summary} rows={2} wide required/><Field label="Article text (Markdown supported)" name="body" value={post?.body} rows={8} wide required/>
    <Field label="SEO title" name="seo_title" value={post?.seo_title}/><Field label="SEO description" name="seo_description" value={post?.seo_description}/>
  </ActionForm>;
  return <><AdminHeading title="Journal" kicker="EDITORIAL"/><datalist id="journal-images">{(assets.data??[]).map(asset=><option key={asset.id} value={`/api/media/${asset.id}`}>{asset.name}</option>)}</datalist><section className="admin-panel"><h2>New article</h2>{form()}</section>
    <div className="admin-accordions">{((data??[]) as Post[]).map(post=><details key={post.slug}><summary>{post.title} <span>{titleCase(post.publication)}</span></summary>{form(post)}</details>)}</div></>;
}
export async function MediaLibrary({params}:{params:Params}) {
  const name=param(params,"q").replace(/[%_]/g,""), mime=param(params,"type");
  const db=service();
  let query=db.from("media_library").select("*").order("created_at",{ascending:false}).limit(100);
  if(name)query=query.ilike("name",`%${name}%`);
  if(mime==="image")query=query.like("mime","image/%");if(mime==="pdf")query=query.eq("mime","application/pdf");
  const {data}=await query;
  return <><AdminHeading title="Media library" kicker="PUBLIC WEBSITE"><p>Upload and manage photos, brochures and floor plans.</p></AdminHeading>
    <section className="admin-panel"><h2>Upload files</h2><UploadMedia standalone/></section>
    <form className="admin-filter" action="/admin/media"><Field label="File name" name="q" value={name}/><Field label="Type" name="type" value={mime} options={[["","All files"],["image","Images"],["pdf","PDF documents"]]}/><button type="submit" className="btn btn-dark">Filter</button></form>
    <div className="media-library-grid">{(data as MediaRecord[]??[]).map(item=>{
      const url=`/api/media/${item.id}`;
      return <article className="admin-panel media-tile" key={item.id}>{item.mime.startsWith("image/")?<div className="admin-media-preview"><Artwork media={{url,alt:item.alt}} sizes="300px"/></div>:<div className="admin-document">PDF document</div>}
        <h3>{item.name}</h3><a className="text-link" href={url} target="_blank">Open file <ArrowUpRight size={15}/></a><label>Asset URL<input value={url} readOnly aria-label="Asset URL"/></label>
        <ActionForm action={mediaCommand} label="Save media details" style="btn-outline" className="form-grid"><input type="hidden" name="id" value={item.id}/><input type="hidden" name="operation" value="update"/><Field label="Alternative text" name="alt" value={item.alt} wide/><Checkbox name="public" checked={item.is_public} label="Explicitly public asset"/></ActionForm>
        <ActionForm action={mediaCommand} label="Delete file" style="btn-outline" confirm="Delete this file from storage? The app checks for references first."><input type="hidden" name="id" value={item.id}/><input type="hidden" name="operation" value="delete"/></ActionForm></article>;
    })}</div>{!data?.length&&<EmptyState title="No files found">Upload photos or documents to add them to the library.</EmptyState>}</>;
}
export async function Customers({params}:{params:Params}) {
  const db=service();
  const search=param(params,"q").replace(/[^\p{L}\p{N}@. _-]/gu,"");
  const status=param(params,"status");
  const page=Math.max(1,Math.min(500,Math.trunc(Number(param(params,"page"))||1)));
  const customer=param(params,"customer");
  const pageSize=15;
  let query=db.rpc("find_customers",{p_search:search,p_status:status,p_id:uuid.safeParse(customer).success?customer:null,p_offset:(page-1)*pageSize,p_limit:pageSize+1});
  if(uuid.safeParse(customer).success)query=query.limit(1);
  const {data}=await query;
  const rows=(data??[]) as (Profile&{email:string;email_verified:boolean;saved:number;inquiries:number;visits:number})[];
  const filter=<form className="admin-filter" action="/admin/users"><Field label="Search" name="q" value={search} placeholder="Name, email or phone"/><Field label="Status" name="status" value={status} options={[["","All accounts"],["active","Active"],["suspended","Suspended"],["deletion","Deletion requested"]]}/><button className="btn btn-dark">Filter</button></form>;
  return <><AdminHeading title="Customers" kicker="CUSTOMER MANAGEMENT"/>{filter}
    {rows.length?<div className="table-scroll"><table className="admin-table"><thead><tr>{["Customer","Registered","Verification","Status","Wishlist","Inquiries","Visits","Actions"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {rows.slice(0,pageSize).map(row=><tr key={row.id}><td><Link href={`/admin/users?customer=${row.id}`}>{row.name||"Unnamed customer"}</Link><small>{row.email}</small><small>{row.phone}</small></td><td>{dayLabel(row.created_at)}</td><td>{row.email_verified?"Email verified":"Unverified"}</td><td>{row.deletion_requested?"Deletion requested":row.active?"Active":"Suspended"}</td><td>{row.saved}</td><td><Link href={`/admin/inquiries?customer=${row.id}`}>{row.inquiries}</Link></td><td><Link href={`/admin/visits?customer=${row.id}`}>{row.visits}</Link></td><td><details className="row-actions"><summary>Manage</summary>
      {[row.active?"suspend":"reactivate",...(row.deletion_requested?["delete"]:[])].map(operation=><ActionForm key={operation} action={manageCustomer} label={titleCase(operation)} style="btn-outline" confirm={operation==="delete"?"Permanently delete this customer’s account?":undefined}><input name="id" type="hidden" value={row.id}/><input type="hidden" name="operation" value={operation}/></ActionForm>)}</details></td></tr>)}
    </tbody></table></div>:<EmptyState title="No customers found" href="/admin/users" label="Clear filters">Customers appear here after creating an account.</EmptyState>}
    <div className="pagination">{page>1&&<Link href={"/admin/users"+queryString(params,{page:String(page-1)})}>Previous</Link>}<span>Page {page}</span>{rows.length>pageSize&&<Link href={"/admin/users"+queryString(params,{page:String(page+1)})}>Next</Link>}</div>
  </>;
}
export async function EmailSettings() {
  const [recipient,{data}]=await Promise.all([ownerEmail(),service().from("email_outbox").select("*").order("created_at",{ascending:false}).limit(40)]);
  const ready=Boolean(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM&&recipient);
  return <><AdminHeading title="Email settings" kicker="TRANSACTIONAL EMAIL"><p>Provider {ready?"configured":"configuration incomplete"}. Sent means the provider accepted the message.</p></AdminHeading>
  <section className="admin-panel"><h2>Owner notifications</h2><ActionForm action={emailCommand} className="form-grid" label="Save recipient"><input type="hidden" name="command" value="settings"/><Field label="Notification email" name="email" type="email" value={recipient} wide/></ActionForm>
    <ActionForm action={emailCommand} label="Send test email" style="btn-outline"><input type="hidden" name="command" value="test"/></ActionForm></section>
  <section className="admin-panel"><h2>Delivery history</h2>{data?.length?<div className="table-scroll"><table className="admin-table"><thead><tr>{["Subject","State","Attempts","Created",""].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{(data as Outbox[]).map(x=><tr key={x.id}><td>{x.subject}</td><td>{titleCase(x.status)}<small>{x.failure||x.provider_id}</small></td><td>{x.attempts}</td><td>{dayLabel(x.created_at)}</td><td>{["failed","pending","unconfigured"].includes(x.status)&&<Retry id={x.id}/>}</td></tr>)}</tbody></table></div>:<p>No emails have been queued.</p>}</section></>;
}
export async function Security() {
  const admin=await requireAdmin();
  const [logs, factors]=await Promise.all([service().from("admin_audit_logs").select("id,action,target,created_at").order("created_at",{ascending:false}).limit(60),admin.db.auth.mfa.listFactors()]);
  const {data}=logs;
  return <><AdminHeading title="Security" kicker="ADMINISTRATION"/><section className="admin-panel"><h2>Administrator account</h2><p>Use the account password controls or request a password recovery link.</p><div className="admin-inline"><Link href="/account/settings" className="btn btn-outline">Change password</Link><Link href="/forgot-password" className="btn btn-outline">Password recovery</Link></div></section>
    <section className="admin-panel"><h2>Two-step verification</h2><MfaSettings factors={(factors.data?.totp??[]).map(factor=>({id:factor.id,name:factor.friendly_name||"Authenticator"}))}/></section>
    <section className="admin-panel"><h2>Audit history</h2>{data?.length?<div className="table-scroll"><table className="admin-table"><thead><tr><th>Action</th><th>Target</th><th>Date</th></tr></thead><tbody>{data.map(row=><tr key={row.id}><td>{row.action}</td><td>{row.target||"—"}</td><td>{dayLabel(row.created_at)}</td></tr>)}</tbody></table></div>:<p>No administrator changes have been recorded.</p>}</section></>;
}
