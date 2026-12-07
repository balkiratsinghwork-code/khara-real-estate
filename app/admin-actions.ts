"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireAdmin, service } from "@/lib/supabase";
import { audit } from "@/lib/server";
import { getSettings } from "@/lib/data";
import { areaToSquareFeet, blogCategories, contactStatuses, defaultSettings, inquiryStatuses, publication, slugify, visitStatuses } from "@/lib/domain";
import { email, formFlag, formText, label, optionalNumber, optionalPhone, propertySchema, slugField, urlField, uuid, visitAppointment } from "@/lib/validation";
import type { ActionResult } from "@/lib/validation";
import type { Lead, Property } from "@/lib/domain";
import { ownerEmail, sendOutbox } from "@/lib/email";
import { mediaReferenced, removeMediaObject } from "@/lib/media";

function invalidate(path="/admin") {
  revalidatePath(path);
  revalidatePath("/","layout");
}
const fail = (message="The change could not be saved.") => ({error:message});
const done = (message="Changes saved.") => ({success:message});
const fields=(form:FormData,keys:string[])=>Object.fromEntries(keys.map(k=>[k,formText(form,k)]));
const numbers=(form:FormData,keys:string[])=>Object.fromEntries(keys.map(k=>[k,optionalNumber(form,k)]));
const checks=(form:FormData,keys:string[])=>Object.fromEntries(keys.map(k=>[k,formFlag(form,k)]));

export async function saveProperty(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const db=service();
  const id=formText(form,"id");
  if(id&&!uuid.safeParse(id).success)return fail("Invalid property.");
  const images=formText(form,"images").split("\n").filter(Boolean).map(line=>{
    const [url,...alt]=line.split("|");
    return {url:url.trim(),alt:alt.join("|").trim()};
  });
  const parsed=propertySchema.safeParse({
    ...fields(form,["title","summary","description","category","location","locality","listing_type","sector","price","area","area_unit","furnishing","construction","facing","ownership","registration","availability","address","postal_code"]),
    ...numbers(form,["previous_price","maintenance","carpet_area","localFactor","bedrooms","bathrooms","parking","floors"]),
    ...checks(form,["verified","featured","negotiable","visible"]),
    slug:formText(form,"slug")||slugify(formText(form,"title")),
    publication:formText(form,"operation")||formText(form,"publication"),
    images,amenities:[...new Set(formText(form,"amenities").split(",").map(x=>x.trim()).filter(Boolean))],
    details:{...fields(form,["neighborhood","landmarks","brochure","floorPlan","video","tour","map","seoTitle","seoDescription"]),
      lat:optionalNumber(form,"lat")??undefined,lng:optionalNumber(form,"lng")??undefined},
  });
  if(!parsed.success)return fail(parsed.error.issues[0]?.message);
  const {address,postal_code,visible,localFactor,...property}=parsed.data;
  const location=await db.from("locations").select("name,state").eq("slug",property.location).maybeSingle();
  if(!location.data)return fail("Choose an existing location.");
  if(!visible && (property.details.lat!==undefined || property.details.lng!==undefined))
    return fail("Remove coordinates when the exact property address is hidden.");
  const p_values={...property,city:location.data.name,state:location.data.state,area_sqft:areaToSquareFeet(property.area,property.area_unit,localFactor??undefined)};
  const {data,error}=await db.rpc("save_property",{p_id:id||null,p_values,p_address:{address,postal_code,visible}});
  if(error||!data)return fail(error?.code==="23505"?"A property with this slug already exists.":undefined);
  await audit(admin.id,id?"property.update":"property.create",data);
  invalidate("/admin/properties");
  if(!id)redirect(`/admin/properties/${data}/edit?saved=1`);
  return done("Property saved.");
}
export async function propertyCommand(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const db=service();
  const id=uuid.safeParse(formText(form,"id"));
  const command=formText(form,"command");
  if(!id.success||!["archive","unpublish","delete","duplicate"].includes(command))return fail("Invalid property action.");
  if(command==="duplicate"){
    const [{data},{data:address}]=await Promise.all([db.from("properties").select("*").eq("id",id.data).maybeSingle(),db.from("property_addresses").select("address,postal_code,visible").eq("property_id",id.data).maybeSingle()]);
    if(!data)return fail("Property unavailable.");
    const p=data as Property;
    const result=await db.rpc("save_property",{p_id:null,p_values:{...p,title:p.title+" (copy)",slug:p.slug+"-copy-"+crypto.randomUUID().slice(0,6),publication:"draft",featured:false},p_address:address||{}});
    if(result.error)return fail();
    await audit(admin.id,"property.duplicate",result.data);
    invalidate("/admin/properties");
    redirect(`/admin/properties/${result.data}/edit`);
  }
  const result=command==="delete"?await db.from("properties").delete().eq("id",id.data).neq("publication","published").select("id").maybeSingle():
    await db.from("properties").update({publication:command==="archive"?"archived":"draft"}).eq("id",id.data).select("id").maybeSingle();
  if(result.error||!result.data)return fail("Only unpublished properties without lead history can be deleted.");
  await audit(admin.id,`property.${command}`,id.data);
  invalidate("/admin/properties");
  return done(command==="delete"?"Property deleted.":"Property publication updated.");
}
export async function saveTaxonomy(table:"categories"|"locations",_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  if(!["categories","locations"].includes(table))return fail();
  const name=label.safeParse(formText(form,"name"));
  const slug=slugField.safeParse(formText(form,"slug")||slugify(formText(form,"name")));
  const image=urlField.safeParse(formText(form,"image"));
  const position=optionalNumber(form,"position")??0;
  if(!name.success||!slug.success||!image.success||!Number.isInteger(position)||position<0||position>1000)return fail("Enter a valid title, slug, image and position.");
  const state=formText(form,"state").slice(0,100);
  if(table==="locations"&&!state)return fail("Enter a state or territory.");
  const prior=formText(form,"prior");
  const values={name:name.data,slug:slug.data,image:image.data,position,active:formFlag(form,"active"),...(table==="locations"?{state,description:formText(form,"description").slice(0,2000)}:{})};
  const db=service();
  const result=prior?await db.from(table).update(values).eq("slug",prior):await db.from(table).insert(values);
  if(result.error)return fail("Choose a unique slug.");
  if(table==="locations"&&prior)await db.from("properties").update({city:name.data,state}).eq("location",slug.data);
  await audit(admin.id,`${table}.save`,slug.data);
  invalidate("/admin/"+table);
  return done();
}
export async function saveWebsite(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const db=service();
  const before=await getSettings();
  const merged={...before};
  const urls=["logo","favicon","aboutImage","contactImage","finalImage","map","instagram","facebook","linkedin"];
  for(const key of Object.keys(defaultSettings) as (keyof typeof defaultSettings)[]) {
    if(!form.has(key))continue;
    const value=formText(form,key);
    if(value.length>12000)return fail("One of the content fields is too long.");
    if(urls.includes(key)&&!urlField.safeParse(value).success)return fail("Use HTTPS links or internal paths for images and links.");
    if(key==="heroImages"&&value.split("\n").some(x=>!urlField.safeParse(x.trim()).success))return fail("Enter safe image URLs, one per line.");
    if(key==="accent"&&!/^#[0-9a-fA-F]{6}$/.test(value))return fail("Enter a six-digit hex color.");
    if(key==="email"&&value&&!email.safeParse(value).success)return fail("Enter a valid public email.");
    if(["phone","whatsapp"].includes(key)&&!optionalPhone.safeParse(value).success)return fail("Enter a valid phone number with country code.");
    if(key==="name"&&!value)return fail("A business name is required.");
    merged[key]=value;
  }
  const {error}=await db.from("website_settings").upsert({key:"main",value:merged});
  if(error)return fail();
  await audit(admin.id,"website.update","main");
  invalidate();
  return done("Website content updated.");
}
export async function savePost(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const parsed=z.object({
    slug:slugField,title:label,author:label,summary:z.string().min(10).max(320),body:z.string().min(20).max(20000),
    category:z.enum(blogCategories),image:urlField,seo_title:z.string().max(100),seo_description:z.string().max(200),publication:z.enum(publication),
  }).safeParse({...fields(form,["title","author","summary","body","category","image","seo_title","seo_description","publication"]),slug:formText(form,"slug")||slugify(formText(form,"title"))});
  if(!parsed.success)return fail(parsed.error.issues[0]?.message);
  const prior=formText(form,"prior");
  const db=service();
  const result=prior?await db.from("blog_posts").update(parsed.data).eq("slug",prior):await db.from("blog_posts").insert(parsed.data);
  if(result.error)return fail("The article could not be saved. Check that the slug is unique.");
  await audit(admin.id,"article.save",parsed.data.slug);
  invalidate("/admin/blog");
  return done("Article saved.");
}
export async function saveTestimonial(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const data=z.object({name:label,quote:z.string().min(12).max(1000),attribution:z.string().max(140)}).safeParse(fields(form,["name","quote","attribution"]));
  const id=formText(form,"id");
  if(!data.success||(id&&!uuid.safeParse(id).success))return fail("Enter the customer’s name and approved testimonial.");
  const values={...data.data,published:formFlag(form,"published")};
  const db=service();
  const result=id?await db.from("testimonials").update(values).eq("id",id):await db.from("testimonials").insert(values);
  if(result.error)return fail();
  await audit(admin.id,"testimonial.save",id||undefined);
  invalidate("/admin/content");
  return done();
}
export async function manageLead(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const id=uuid.safeParse(formText(form,"id"));
  if(!id.success)return fail();
  const db=service();
  const {data}=await db.from("leads").select("*").eq("id",id.data).maybeSingle();
  if(!data)return fail("This request no longer exists.");
  const lead=data as Lead;
  const operation=formText(form,"operation");
  const note=formText(form,"note");
  let error:unknown;
  if(operation==="read"||operation==="unread"){
    ({error}=await db.from("leads").update({read_at:operation==="read"?new Date().toISOString():null}).eq("id",lead.id));
  } else if(operation==="note" && note.length>=2 && note.length<=4000){
    ({error}=await db.from("internal_notes").insert({lead_id:lead.id,author_id:admin.id,body:note}));
  } else if(operation==="reply" && note.length>=2 && note.length<=4000){
    const s=await getSettings();
    ({error}=await db.from("email_outbox").insert({lead_id:lead.id,variant:"administrator-reply",recipient:lead.email,subject:`Re: ${lead.reference} | ${s.name}`,body:note}));
    if(!error)after(async()=>{await sendOutbox({lead:lead.id});});
  } else if(operation==="status"){
    const status=formText(form,"status");
    const statuses:readonly string[]=lead.kind==="visit"?visitStatuses:lead.kind==="contact"?contactStatuses:inquiryStatuses;
    if(!statuses.includes(status))return fail("Choose a valid status.");
    if(status===lead.status)return done("Status is already current.");
    const appointment=visitAppointment.safeParse({date:formText(form,"date")||String(lead.details.date||""),time:formText(form,"time")||String(lead.details.time||"")});
    const needsAppointment=lead.kind==="visit"&&["Confirmed","Rescheduled"].includes(status);
    if(needsAppointment&&!appointment.success)return fail("Choose a valid future date and time for the appointment.");
    const details=needsAppointment&&appointment.success?{confirmed_date:appointment.data.date,confirmed_time:appointment.data.time}:{};
    const notification=lead.kind==="visit"?{recipient:lead.email,subject:`Property visit update | ${lead.reference}`,body:`Hello ${lead.name},\n\nYour visit request for ${lead.property_snapshot.title||"the property"} is now marked ${status.toLowerCase()}.${needsAppointment&&appointment.success?`\nAppointment: ${appointment.data.date} at ${appointment.data.time} IST.`:""}\n\nKhara Real Estate`}:null;
    ({error}=await db.rpc("update_lead",{p_id:lead.id,p_status:status,p_details:details,p_email:notification}));
    if(!error&&notification)after(async()=>{await sendOutbox({lead:lead.id});});
  } else return fail("Choose an action and fill in its required fields.");
  if(error)return fail();
  await audit(admin.id,`lead.${operation}`,lead.id);
  revalidatePath("/admin","layout");
  revalidatePath("/account","layout");
  return done(operation==="reply"?"Reply queued for email delivery.":"Request updated.");
}
export async function manageCustomer(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const id=uuid.safeParse(formText(form,"id"));
  const operation=formText(form,"operation");
  if(!id.success||!["suspend","reactivate","delete"].includes(operation))return fail();
  const db=service();
  const role=await db.from("user_roles").select("role").eq("user_id",id.data).maybeSingle();
  if(role.error||role.data||id.data===admin.id)return fail("Administrator accounts cannot be changed here.");
  if(operation==="delete"){
    const {data}=await db.from("profiles").select("deletion_requested").eq("id",id.data).maybeSingle();
    if(!data?.deletion_requested)return fail("An open account deletion request is required.");
    const result=await db.auth.admin.deleteUser(id.data);
    if(result.error)return fail("The account could not be deleted.");
  } else {
    const active=operation==="reactivate";
    const result=await db.auth.admin.updateUserById(id.data,{ban_duration:active?"none":"876000h"});
    if(result.error)return fail("The authentication provider could not change this account.");
    const profile=await db.from("profiles").update({active}).eq("id",id.data);
    if(profile.error){
      await db.auth.admin.updateUserById(id.data,{ban_duration:active?"876000h":"none"});
      return fail("The account status could not be synchronized.");
    }
  }
  await audit(admin.id,`customer.${operation}`,id.data);
  revalidatePath("/admin/users");
  return done();
}
export async function emailCommand(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const db=service();
  const command=formText(form,"command");
  if(command==="settings"){
    const value=formText(form,"email");
    const parsed=email.safeParse(value);
    if(value&&!parsed.success)return fail("Enter a valid recipient email.");
    const {error}=await db.from("private_settings").upsert({key:"notifications",value:{email:parsed.success?parsed.data:""}});
    if(error)return fail();
    await audit(admin.id,"email.settings");
  } else if(command==="test"){
    const recipient=await ownerEmail();
    if(!recipient||!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM)return fail("Configure the recipient, Resend key and verified sender first.");
    const {data,error}=await db.from("email_outbox").insert({variant:"test",recipient,subject:"Khara Real Estate test email",body:"The owner notification settings are configured for this application."}).select("id").single();
    if(error)return fail();
    const result=await sendOutbox({email:data.id});
    if(!result.sent)return fail("The provider did not accept the test email. Check the delivery log.");
    await audit(admin.id,"email.test",data.id);
  } else if(command==="retry"){
    const id=uuid.safeParse(formText(form,"id"));
    if(!id.success)return fail();
    const {data,error}=await db.from("email_outbox").update({next_attempt_at:new Date().toISOString()}).eq("id",id.data).in("status",["pending","failed","unconfigured"]).lt("attempts",6).select("id").maybeSingle();
    if(error||!data)return fail("This notification is ineligible for retry.");
    const result=await sendOutbox({email:id.data});
    await audit(admin.id,"email.retry",id.data);
    revalidatePath("/admin","layout");
    return result.sent?done("The provider accepted the email."):fail("The notification could not be sent. Review its delivery state.");
  } else return fail();
  revalidatePath("/admin/email-settings");
  return done(command==="test"?"The provider accepted the test email.":"Notification settings updated.");
}
export async function mediaCommand(_:ActionResult,form:FormData):Promise<ActionResult> {
  const admin=await requireAdmin();
  const id=uuid.safeParse(formText(form,"id"));
  if(!id.success)return fail();
  const db=service();
  const operation=formText(form,"operation");
  if(operation==="delete"){
    const {data}=await db.from("media_library").select("path").eq("id",id.data).maybeSingle();
    if(!data)return fail("Media not found.");
    try {
      if(await mediaReferenced(`/api/media/${id.data}`,false))return fail("Remove this file from all listings and site content before deleting it.");
      await removeMediaObject(data.path);
    } catch {return fail("The file could not be safely removed.");}
    const {error}=await db.from("media_library").delete().eq("id",id.data);
    if(error)return fail();
  } else if(operation==="update"){
    const {error}=await db.from("media_library").update({alt:formText(form,"alt").slice(0,160),is_public:formFlag(form,"public")}).eq("id",id.data);
    if(error)return fail();
  } else return fail();
  await audit(admin.id,`media.${operation}`,id.data);
  invalidate("/admin/media");
  return done();
}
