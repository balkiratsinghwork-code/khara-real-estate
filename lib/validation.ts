import { z } from "zod";
import { areaUnits, availability, contactTypes, indiaToday, inquiryTypes, publication, safeUrl } from "./domain";

export const email = z.email("Enter a valid email address.").max(254).transform(s=>s.toLowerCase());
export const phone = z.string().trim().regex(/^\+?[0-9 ().-]{8,24}$/,"Enter a valid phone number.").refine(s=>s.replace(/\D/g,"").length>=8,"Enter a valid phone number.");
export const optionalPhone = z.union([z.literal(""),phone]);
export const password = z.string().min(10,"Use at least 10 characters.").max(100);
export const uuid = z.uuid();
export const label = z.string().trim().min(2).max(120);
export const urlField = z.string().trim().max(800).refine(safeUrl,"Use an HTTPS link or a path on this website.");
export const slugField = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,"Use lower-case letters, numbers and hyphens.").max(140);
const visitDate = z.iso.date().refine(v=>v>=indiaToday(),"Choose today or a future date.");
const visitTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/,"Choose a valid time.");
const visitSchedule = z.object({date:visitDate,time:visitTime}).refine(({date,time})=>
  Date.parse(`${date}T${time}:00+05:30`) > Date.now(), {message:"Choose a time in the future.",path:["time"]});
export const visitAppointment = visitSchedule;
const commonLead = z.object({
  key:uuid,name:label,email,phone,
  consent:z.literal("on",{error:"Accept the privacy policy to continue."}),
  website:z.string().max(0,"The request could not be accepted."),
});
export const leadSchema = z.discriminatedUnion("kind",[
  commonLead.extend({kind:z.literal("contact"),subject:label,category:z.enum(contactTypes),message:z.string().trim().min(10).max(4000)}),
  commonLead.extend({kind:z.literal("inquiry"),property_id:uuid,category:z.enum(inquiryTypes),message:z.string().trim().min(10).max(4000),
    budget:z.string().trim().max(80),method:z.enum(["","Email","Phone","WhatsApp"]),preferred:z.string().trim().max(120)}),
  commonLead.extend({kind:z.literal("visit"),property_id:uuid,date:visitDate,time:visitTime,
    visitors:z.coerce.number().int().min(1).max(15),message:z.string().trim().max(4000)}),
]);
export const propertySchema = z.object({
  title:label,slug:slugField,summary:z.string().trim().max(300),description:z.string().trim().max(14000),
  category:slugField,location:slugField,locality:z.string().trim().max(100),
  listing_type:z.enum(["buy","rent"]),sector:z.enum(["residential","commercial"]),price:z.coerce.number().positive().max(1e13),
  area:z.coerce.number().positive().max(1e9),area_unit:z.enum(areaUnits),
  previous_price:z.number().positive().max(1e13).nullable(),maintenance:z.number().nonnegative().max(1e13).nullable(),
  carpet_area:z.number().positive().max(1e9).nullable(),localFactor:z.number().positive().max(1e5).nullable(),
  bedrooms:z.number().int().min(0).max(100).nullable(),bathrooms:z.number().int().min(0).max(100).nullable(),
  parking:z.number().int().min(0).max(1000).nullable(),floors:z.number().int().min(0).max(500).nullable(),
  furnishing:z.string().max(80),construction:z.string().max(80),facing:z.string().max(50),
  ownership:z.string().max(80),registration:z.string().max(160),
  availability:z.enum(availability),publication:z.enum(publication),verified:z.boolean(),featured:z.boolean(),negotiable:z.boolean(),
  address:z.string().trim().max(250),postal_code:z.string().trim().max(20),visible:z.boolean(),
  amenities:z.array(z.string().trim().min(1).max(80)).max(40),
  images:z.array(z.object({url:urlField.min(1),alt:z.string().max(160)})).max(20),
  details:z.object({
    neighborhood:z.string().max(3000),landmarks:z.string().max(1000),brochure:urlField,floorPlan:urlField,video:urlField,tour:urlField,map:urlField,
    lat:z.number().min(-90).max(90).optional(),lng:z.number().min(-180).max(180).optional(),
    seoTitle:z.string().max(100),seoDescription:z.string().max(200),
  }),
}).superRefine((p, ctx) => {
  if (p.publication === "published" && (!p.description || !p.images.length)) {
    ctx.addIssue({code:"custom",path:["publication"],message:"Add a description and at least one image before publishing."});
  }
});
export type ActionResult = {error?:string;success?:string;reference?:string;id?:string};
export const formText = (form: FormData,key: string) => String(form.get(key) ?? "").trim();
export const optionalNumber = (form: FormData,key: string) => {
  const value = formText(form,key);
  return value === "" ? null : Number(value);
};
export const formFlag = (form: FormData,key: string) => form.get(key) === "on";
export const passwordInput = (form: FormData,key: string) => String(form.get(key) ?? "");
