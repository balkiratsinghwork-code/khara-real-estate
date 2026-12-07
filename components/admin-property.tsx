import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { propertyCommand, saveProperty } from "@/app/admin-actions";
import { ActionForm } from "./action-form";
import { Artwork, EmptyState } from "./ui";
import { ImageFields } from "./admin-media";
import { amenities, areaUnits, availability, cover, dayLabel, listedPrice, listingPlace, propertyRef, publication, titleCase } from "@/lib/domain";
import type { Category, Location, Property } from "@/lib/domain";
import { param, queryString } from "@/lib/data";
import type { Params } from "@/lib/data";
import { service } from "@/lib/supabase";

export function Field({label,name,value="",type="text",required=false,wide=false,options,placeholder,rows,step,list}:{label:string;name:string;value?:string|number|null;type?:string;required?:boolean;wide?:boolean;options?:(string|[string,string])[];placeholder?:string;rows?:number;step?:string;list?:string}) {
  return <label className={wide?"full":""}>{label}{options?<select name={name} aria-label={label} defaultValue={value??""} required={required}>{options.map(option=>{
    const [key,text]=typeof option==="string"?[option,option]:option;
    return <option value={key} key={key}>{text||"—"}</option>;
  })}</select>:rows?<textarea name={name} defaultValue={value??""} required={required} rows={rows} placeholder={placeholder}/>:<input name={name} type={type} defaultValue={value??""} required={required} placeholder={placeholder} step={step} list={list}/>}</label>;
}
export function Checkbox({name,label,checked}:{name:string;label:string;checked?:boolean}){return <label className="check-label"><input type="checkbox" name={name} defaultChecked={checked}/>{label}</label>;}
export async function PropertyEditor({property:p,categories,locations,afterSave}:{property?:Property;categories:Category[];locations:Location[];afterSave?:boolean}) {
  const db=service();
  const [media,addr]=await Promise.all([db.from("media_library").select("id,name,alt,mime").order("created_at",{ascending:false}).limit(100),p?db.from("property_addresses").select("*").eq("property_id",p.id).maybeSingle():Promise.resolve({data:null})]);
  const address=addr.data;
  const details=p?.details??{};
  const section=(number:number,title:string,children:React.ReactNode)=><fieldset className="admin-form-section"><legend><span>{number.toString().padStart(2,"0")}</span> {title}</legend><div className="form-grid">{children}</div></fieldset>;
  return <>
    <div className="admin-heading"><div><p className="admin-kicker">INVENTORY MANAGEMENT</p><h1>{p?"Edit property":"Add property"}</h1>{p&&<p>{propertyRef(p.reference)} · {titleCase(p.publication)}</p>}</div>
    {p&&<Link className="btn btn-outline" target="_blank" href={p.publication==="published"?`/properties/${p.slug}`:`/admin/properties/${p.id}/preview`}>{p.publication==="published"?"View public listing":"Preview draft"} <ArrowUpRight size={16}/></Link>}</div>
    {afterSave&&<p className="form-confirm">Property created.</p>}
    <ActionForm action={saveProperty} label={p?"Save property":"Create property"} className="admin-editor">
      {p&&<input name="id" type="hidden" value={p.id}/>}
      {section(1,"Basic information",<>
        <Field label="Property title" name="title" value={p?.title} required wide/><Field label="Property category" name="category" value={p?.category||categories[0]?.slug} options={categories.map(c=>[c.slug,c.name])} required/>
        <Field label="Listing type" name="listing_type" value={p?.listing_type||"buy"} options={[["buy","For sale"],["rent","For rent"]]} required/>
        <Field label="Sector" name="sector" value={p?.sector||"residential"} options={[["residential","Residential"],["commercial","Commercial"]]}/>
        <Field label="Short summary" name="summary" value={p?.summary} wide rows={2}/><Field label="Detailed description" name="description" value={p?.description} wide rows={5}/>
      </>)}
      {section(2,"Pricing",<>
        <Field label="Asking price (₹ or ₹ per month for rental)" name="price" type="number" step="0.01" value={p?.price} required/>
        <Field label="Previous price (₹)" name="previous_price" type="number" step="0.01" value={p?.previous_price}/>
        <Field label="Maintenance (₹)" name="maintenance" type="number" step="0.01" value={p?.maintenance}/><Checkbox name="negotiable" label="Price is negotiable" checked={p?.negotiable}/>
      </>)}
      {section(3,"Location",<>
        <Field label="City and state" name="location" options={locations.map(l=>[l.slug,`${l.name}, ${l.state}`])} value={p?.location||locations[0]?.slug} required/><Field label="Locality" name="locality" value={p?.locality}/>
        <Field label="Street address" name="address" value={address?.address}/><Field label="Postal code" name="postal_code" value={address?.postal_code}/>
        <Field label="Latitude" name="lat" type="number" step="any" value={details.lat}/><Field label="Longitude" name="lng" type="number" step="any" value={details.lng}/>
        <Field label="Public map link (use an approximate location if address is hidden)" name="map" value={details.map}/><Checkbox name="visible" label="Display the exact address" checked={address?.visible}/>
        <Field label="Neighbourhood" name="neighborhood" value={details.neighborhood} wide rows={2}/><Field label="Nearby landmarks" name="landmarks" value={details.landmarks} wide rows={2}/>
      </>)}
      {section(4,"Specifications",<>
        <Field label="Total area" name="area" type="number" step="0.01" value={p?.area} required/><Field label="Area unit" name="area_unit" value={p?.area_unit||"sq ft"} options={[...areaUnits]}/>
        <Field label="Local conversion in square feet per marla or kanal" name="localFactor" type="number" step="any" value={p&&["marla","kanal"].includes(p.area_unit)&&p.area_sqft?p.area_sqft/p.area:null}/>
        <Field label="Carpet area" name="carpet_area" type="number" step="0.01" value={p?.carpet_area}/>
        <Field label="Bedrooms" name="bedrooms" type="number" value={p?.bedrooms}/><Field label="Bathrooms" name="bathrooms" type="number" value={p?.bathrooms}/><Field label="Parking spaces" name="parking" type="number" value={p?.parking}/><Field label="Floors" name="floors" type="number" value={p?.floors}/>
        <Field label="Facing" name="facing" value={p?.facing}/><Field label="Furnishing" name="furnishing" options={["","Furnished","Semi-Furnished","Unfurnished"]} value={p?.furnishing}/>
        <Field label="Construction" name="construction" options={["","Ready to Move","Under Construction","New Launch"]} value={p?.construction}/>
        <Field label="Ownership type" name="ownership" value={p?.ownership}/><Field label="Registration or RERA information" name="registration" value={p?.registration} wide/>
      </>)}
      {section(5,"Amenities",<Field label="Amenities, separated by commas" name="amenities" rows={2} wide value={p?.amenities.join(", ")} placeholder={amenities.slice(0,4).join(", ")}/>)}
      {section(6,"Photography and documents",<>
        <ImageFields initial={p?.images.map(i=>`${i.url} | ${i.alt}`).join("\n")||""} library={(media.data??[]).filter(item=>item.mime.startsWith("image/"))}/>
        <datalist id="property-documents">{(media.data??[]).map(item=><option key={item.id} value={`/api/media/${item.id}`}>{item.name}</option>)}</datalist><Field label="Brochure PDF link" name="brochure" value={details.brochure} list="property-documents"/><Field label="Floor plan link" name="floorPlan" value={details.floorPlan} list="property-documents"/>
        <Field label="Video tour URL" name="video" value={details.video}/><Field label="Virtual tour URL" name="tour" value={details.tour}/>
      </>)}
      {section(7,"Publication",<>
        <Field label="URL slug (generated if blank)" name="slug" value={p?.slug}/><Field label="Availability" name="availability" value={p?.availability||"Available"} options={[...availability]}/>
        <Field label="Publication status" name="publication" value={p?.publication||"draft"} options={publication.map(x=>[x,titleCase(x)])}/>
        <Field label="SEO title" name="seoTitle" value={details.seoTitle}/><Field label="SEO description" name="seoDescription" value={details.seoDescription} wide/>
        <Checkbox name="featured" label="Feature on homepage" checked={p?.featured}/><Checkbox name="verified" label="Mark as verified" checked={p?.verified}/>
      </>)}
      <div className="admin-inline publishing-actions"><button type="submit" className="btn btn-outline" name="operation" value="draft">Save as draft</button><button type="submit" className="btn btn-gold" name="operation" value="published">Publish property</button></div>
    </ActionForm>
  </>;
}
export function PropertyPreview({property:p}:{property:Property}){
  const media=cover(p);
  return <><div className="admin-heading"><div><p className="admin-kicker">ADMINISTRATOR PREVIEW · {titleCase(p.publication)}</p><h1>{p.title}</h1><p>{listingPlace(p)} · {propertyRef(p.reference)}</p></div>
    <Link className="btn btn-outline" href={`/admin/properties/${p.id}/edit`}>Back to editor</Link></div>
    <div className="preview-media"><Artwork media={media} sizes="(max-width: 800px) 100vw, 65vw"/></div>
    <section className="admin-panel"><h2>{listedPrice(p)}</h2><p>{p.availability} · {p.category.replaceAll("-"," ")}</p><p className="prose-text">{p.description||p.summary}</p></section>
  </>;
}
export async function Inventory({params}:{params:Params}) {
  const status=param(params,"status"), search=param(params,"q").replace(/[^\p{L}\p{N} ]/gu," ").trim();
  const page=Math.max(1,Math.min(500,Number(param(params,"page"))||1));
  const sort=param(params,"sort");
  const size=15;
  const db=service();
  let query=db.from("properties").select("*,leads(count)",{count:"exact"}).eq("leads.kind","inquiry").order(sort==="price"?"price":sort==="title"?"title":"updated_at",{ascending:sort==="title"});
  if(search)query=query.textSearch("search_document",search,{type:"plain",config:"simple"});
  if(status)query=query.eq("publication",status);
  const result=await query.range((page-1)*size,page*size-1);
  const items=(result.data??[]) as (Property&{leads:{count:number}[]})[];
  const endpoint="/admin/properties";
  return <>
    <div className="admin-heading"><div><p className="admin-kicker">INVENTORY MANAGEMENT</p><h1>Properties</h1><p>{result.count??0} listings</p></div><Link href="/admin/properties/new" className="btn btn-gold"><Plus size={17}/> Add property</Link></div>
    <form className="admin-filter" action={endpoint}><Field label="Search" name="q" value={search} placeholder="Title or city"/><Field label="Status" name="status" value={status} options={[["","All statuses"],...publication.map(x=>[x,titleCase(x)] as [string,string])]}/><Field label="Sort by" name="sort" value={sort} options={[["","Last updated"],["price","Highest price"],["title","Title"]]}/><button className="btn btn-dark" type="submit">Filter</button></form>
    {items.length?<div className="table-scroll"><table className="admin-table"><thead><tr>{["Property","Price","Location","Publication","Views","Inquiries","Updated","Actions"].map(x=><th key={x}>{x}</th>)}</tr></thead>
      <tbody>{items.map(p=><tr key={p.id}><td><div className="admin-property-cell"><div><Artwork media={cover(p)} sizes="70px"/></div><span><Link href={`/admin/properties/${p.id}/edit`}>{p.title}</Link><small>{propertyRef(p.reference)} · {p.category.replaceAll("-"," ")}</small></span></div></td><td>{listedPrice(p)}</td><td>{listingPlace(p)}</td><td><span className="status-tag">{titleCase(p.publication)}</span><small>{p.availability}</small></td><td>{p.views}</td><td>{p.leads?.[0]?.count??0}</td><td>{dayLabel(p.updated_at)}</td>
        <td><details className="row-actions"><summary>Manage</summary><Link href={`/admin/properties/${p.id}/edit`}>Edit property</Link>{(p.publication==="published"?["unpublish","archive","duplicate"]:p.publication==="archived"?["duplicate","delete"]:["archive","duplicate","delete"]).map(command=><ActionForm key={command} action={propertyCommand} label={titleCase(command)} style="btn-outline" confirm={command==="delete"?"Delete this unpublished property permanently?":undefined}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="command" value={command}/></ActionForm>)}</details></td></tr>)}</tbody>
    </table></div>:<EmptyState title={result.error?"Properties could not load":"No properties found"} href={endpoint} label="Clear filters">Add a property or change the current filters.</EmptyState>}
    <div className="pagination">{page>1&&<Link href={endpoint+queryString(params,{page:String(page-1)})}>Previous</Link>}<span>Page {page}</span>{(result.count??0)>page*size&&<Link href={endpoint+queryString(params,{page:String(page+1)})}>Next</Link>}</div>
  </>;
}
