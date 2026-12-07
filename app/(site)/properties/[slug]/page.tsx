import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Bath, BedDouble, Car, Check, FileText, MapPin, MessageCircle, MoveDiagonal, Phone } from "lucide-react";
import { catalog, getCategories, getProperty, getSettings, origin } from "@/lib/data";
import { areaLabel, cover, dayLabel, isInquirable, listedPrice, listingPlace, propertyRef, whatsappLink, safeUrl } from "@/lib/domain";
import { currentUser, publicDb } from "@/lib/supabase";
import { Breadcrumb, Eyebrow } from "@/components/ui";
import { CompareButton, SaveButton } from "@/components/selections";
import { RequestPanel } from "@/components/lead-form";
import { EmiCalculator, Gallery, RecordView, Share } from "@/components/property-tools";
import { PropertyCard } from "@/components/property-card";
import { PropertySelections } from "@/components/property-selections";
const getPublicAddress=async (id:string)=>(await publicDb().from("property_addresses").select("address,postal_code").eq("property_id",id).maybeSingle()).data;
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  const p=await getProperty((await params).slug);
  if(!p)return {};
  const title=p.details.seoTitle||`${p.title} in ${p.city}`;
  const description=p.details.seoDescription||p.summary;
  return {title,description,alternates:{canonical:`/properties/${p.slug}`},openGraph:{title,description,images:[cover(p).url]},robots:p.demo?{index:false,follow:true}:undefined};
}
export default async function Page({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{request?:string}>}) {
  const {slug}=await params;
  const [p,settings,user,categories,search]=await Promise.all([getProperty(slug),getSettings(),currentUser(),getCategories(),searchParams]);
  if(!p)notFound();
  const [nearby,address]=await Promise.all([catalog({location:p.location}),getPublicAddress(p.id)]);
  const similar=nearby.properties.filter(x=>x.id!==p.id).slice(0,3);
  const category=categories.find(c=>c.slug===p.category)?.name||p.category.replaceAll("-"," ");
  const link=`${origin()}/properties/${p.slug}`;
  const share=whatsappLink(settings.whatsapp,`Hello ${settings.name}, I am interested in ${p.title}. Please provide more information.\n\nProperty Link: ${link}`);
  const specs=[["Listing type",p.listing_type==="rent"?"For rent":"For sale"],["Property type",category],["Carpet area",p.carpet_area?areaLabel(p.carpet_area,p.area_unit):""],
    ["Floors",p.floors],["Facing",p.facing],["Construction",p.construction],["Furnishing",p.furnishing],["Ownership",p.ownership],["Registration / RERA",p.registration],["Last updated",dayLabel(p.updated_at)]];
  const links=[["Brochure",p.details.brochure],["Floor plan",p.details.floorPlan],["Video tour",p.details.video],["Virtual tour",p.details.tour]] as const;
  const mapKey=process.env.NEXT_PUBLIC_MAPS_API_KEY;
  const mapLocation=p.details.lat!==undefined&&p.details.lng!==undefined?`${p.details.lat},${p.details.lng}`:address?.address||listingPlace(p);
  const structured={"@context":"https://schema.org","@type":"RealEstateListing",name:p.title,description:p.summary,url:link,image:new URL(cover(p).url,origin()).href,datePosted:p.created_at};
  return <article className="shell detail-page">
    {!p.demo&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replaceAll("<","\\u003c")}}/>}
    <RecordView id={p.id}/>
    <Breadcrumb items={[{label:"Properties",href:"/properties"},{label:p.title}]}/>
    <div className="detail-heading"><div><Eyebrow>{category}</Eyebrow><h1>{p.title}</h1><p><MapPin size={17}/>{listingPlace(p)}, {p.state} <span>·</span> {propertyRef(p.reference)}</p></div><div className="detail-utilities"><SaveButton id={p.id} text/><CompareButton id={p.id} text/><Share title={p.title}/></div></div>
    {p.demo&&<p className="demo-notice">Demonstration listing. Property details and imagery are illustrative.</p>}
    <div className="detail-grid">
      <div className="detail-main">
        <Gallery images={p.images.length?p.images:[cover(p)]} title={p.title}/>
        <section className="detail-facts"><span><MoveDiagonal/>{areaLabel(p.area,p.area_unit)}</span>{p.bedrooms!==null&&<span><BedDouble/>{p.bedrooms} Bedrooms</span>}{p.bathrooms!==null&&<span><Bath/>{p.bathrooms} Bathrooms</span>}{p.parking!==null&&<span><Car/>{p.parking} Parking</span>}</section>
        <section className="detail-section"><Eyebrow>THE PROPERTY</Eyebrow><h2>About this address</h2><p className="prose-text">{p.description||p.summary}</p>
          <dl className="spec-grid">{specs.filter(([,value])=>value!==null&&value!=="").map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {links.some(([,url])=>url)&&<div className="doc-links">{links.map(([label,url])=>url&&safeUrl(url)&&<a className="btn btn-outline" key={label} href={url} target="_blank" rel="noreferrer"><FileText size={17}/>{label}<ArrowUpRight size={15}/></a>)}</div>}
        </section>
        {p.amenities.length>0&&<section className="detail-section"><h2>Amenities</h2><ul className="amenity-grid">{p.amenities.map(a=><li key={a}><Check size={17}/>{a}</li>)}</ul></section>}
        <section className="detail-section"><h2>Location &amp; neighbourhood</h2><p><MapPin size={16}/> {address?.address||listingPlace(p)}{address?.postal_code&&`, ${address.postal_code}`}</p><p className="prose-text">{p.details.neighborhood}</p>{p.details.landmarks&&<p className="prose-text">{p.details.landmarks}</p>}
          {mapKey&&<div className="map-results"><iframe title={`Map of ${p.city}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(mapKey)}&q=${encodeURIComponent(mapLocation)}`}/></div>}
          {p.details.map&&safeUrl(p.details.map)&&<a className="text-link" href={p.details.map} target="_blank" rel="noreferrer">Open map <ArrowUpRight size={16}/></a>}
        </section>
        {p.listing_type==="buy"&&<section className="detail-section"><h2>Estimate your home loan</h2><EmiCalculator price={p.price}/></section>}
      </div>
      <aside className="detail-aside" id="inquire">
        <span className="availability"><i/>{p.availability}</span><h2>{listedPrice(p)}</h2>
        {p.negotiable&&<p>Price is negotiable.</p>}{p.verified&&<p><Check size={16}/> Verified listing</p>}
        <div className="aside-break"/>
        {isInquirable(p)&&<RequestPanel initial={search.request} property={{id:p.id,title:p.title,reference:propertyRef(p.reference),rent:p.listing_type==="rent"}} prefill={{name:user?.profile.name,email:user?.email,phone:user?.profile.phone}}>
          {(settings.phone||share)&&<div className="direct-actions">{settings.phone&&<a href={`tel:${settings.phone}`}><Phone size={16}/>Call now</a>}{share&&<a href={share} target="_blank" rel="noreferrer"><MessageCircle size={16}/>WhatsApp</a>}</div>}
        </RequestPanel>}
        {!isInquirable(p)&&<Link className="btn btn-outline" href="/properties">See other properties</Link>}
      </aside>
    </div>
    {similar.length>0&&<section className="section-spacing"><h2>Similar properties</h2><div className="property-grid">{similar.map(item=><PropertyCard key={item.id} property={item}/>)}</div></section>}
    <section className="section-spacing recent-section"><PropertySelections mode="recent" exclude={p.id}/></section>
  </article>;
}
