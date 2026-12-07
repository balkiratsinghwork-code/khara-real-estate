import "server-only";
import { cache } from "react";
import { dbEnabled, publicDb } from "./supabase";
import { defaultSettings } from "./domain";
import type { Category, Location, Post, Property, Settings, Testimonial } from "./domain";

export const origin = () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/,"");
export const getSettings = cache(async (): Promise<Settings> => {
  if (!dbEnabled) return defaultSettings;
  const {data} = await publicDb().from("website_settings").select("value").eq("key","main").maybeSingle();
  return {...defaultSettings,...data?.value};
});
export const getCategories = cache(async () => {
  if (!dbEnabled) return [];
  const {data} = await publicDb().from("categories").select("*").order("position").order("name");
  return (data ?? []) as Category[];
});
export const getLocations = cache(async () => {
  if (!dbEnabled) return [];
  const {data} = await publicDb().from("locations").select("*").order("position").order("name");
  return (data ?? []) as Location[];
});
export const getProperty = cache(async (slug: string) => {
  if (!dbEnabled || !/^[a-z0-9-]{1,140}$/.test(slug)) return null;
  const {data,error} = await publicDb().from("properties").select("*").eq("slug",slug).maybeSingle();
  if (error) throw new Error("The listing could not be loaded.");
  return data as Property | null;
});
export const featuredProperties = async () => {
  if (!dbEnabled) return [];
  const {data} = await publicDb().from("properties").select("*").eq("featured",true).order("reference").limit(6);
  return (data ?? []) as Property[];
};
export async function propertySet(ids: string[]) {
  if (!dbEnabled || !ids.length) return [];
  const {data} = await publicDb().from("properties").select("*").in("id",ids.slice(0,60));
  const rows = (data ?? []) as Property[];
  const byId = new Map(rows.map(p=>[p.id,p]));
  return ids.flatMap(id=>byId.has(id)?[byId.get(id)!]:[]);
}
export async function inventoryStats() {
  if (!dbEnabled) return {categories:[],locations:[]};
  const [categories,locations] = await Promise.all([
    publicDb().rpc("catalog_category_stats"),
    publicDb().rpc("catalog_location_stats"),
  ]);
  return {
    categories:(categories.data ?? []) as {slug:string;count:number}[],
    locations:(locations.data ?? []) as {slug:string;count:number;starting:number|null}[],
  };
}
export type Params = Record<string,string|string[]|undefined>;
export const param = (params: Params, key: string) => {
  const val = params[key];
  return (Array.isArray(val) ? val[0] : val)?.trim().slice(0,150) || "";
};
export function queryString(params: Params, changes: Record<string,string|null>={}) {
  const out = new URLSearchParams();
  for (const name of Object.keys(params)) {
    const value = param(params,name);
    if (value) out.set(name,value);
  }
  for (const [name,value] of Object.entries(changes)) {
    if (value) out.set(name,value);
    else out.delete(name);
  }
  return out.size ? `?${out.toString()}` : "";
}
export const pageSize = 12;
export async function catalog(params: Params) {
  const page = Math.max(1,Math.min(500,Number.parseInt(param(params,"page"),10)||1));
  if (!dbEnabled) return {properties:[],total:0,page,failed:false};
  let query = publicDb().from("properties").select("*",{count:"exact"});
  const q = param(params,"q").replace(/[^\p{L}\p{N} ]/gu," ").trim();
  if (q) query = query.textSearch("search_document",q,{type:"plain",config:"simple"});
  for(const [key,column] of Object.entries({type:"listing_type",sector:"sector",category:"category",location:"location",state:"state",locality:"locality",furnishing:"furnishing",construction:"construction",availability:"availability"})) {
    const value = param(params,key);
    if (value) query = key==="locality"?query.ilike(column,value.replace(/[%_]/g,"")):query.eq(column,value);
  }
  for(const [key,column] of Object.entries({minPrice:"price",minArea:"area_sqft",beds:"bedrooms",baths:"bathrooms",parking:"parking",maxPrice:"price",maxArea:"area_sqft"})) {
    const value = Number(param(params,key));
    if (Number.isFinite(value) && value>0) query = key.startsWith("max")?query.lte(column,value):query.gte(column,value);
  }
  const amenity = param(params,"amenity");
  if(amenity) query = query.contains("amenities",[amenity]);
  if(param(params,"verified")==="true") query=query.eq("verified",true);
  const sort = param(params,"sort");
  if(sort === "price-asc" || sort === "price-desc") query = query.order("price",{ascending:sort==="price-asc"});
  if(sort === "largest") query = query.order("area_sqft",{ascending:false,nullsFirst:false});
  if(sort === "popular") query = query.order("views",{ascending:false});
  if(!sort || sort === "recommended") query = query.order("featured",{ascending:false});
  const {data,count,error} = await query.order("created_at",{ascending:false}).order("id").range((page-1)*pageSize,page*pageSize-1);
  return {properties:(data ?? []) as Property[],total:count ?? 0,page,failed:Boolean(error)};
}
export async function getPosts(limit=30) {
  if (!dbEnabled) return [];
  const {data} = await publicDb().from("blog_posts").select("*").order("published_at",{ascending:false}).limit(limit);
  return (data ?? []) as Post[];
}
export const getPost = cache(async (slug: string) => {
  if (!dbEnabled || !/^[a-z0-9-]{1,140}$/.test(slug)) return null;
  const {data} = await publicDb().from("blog_posts").select("*").eq("slug",slug).maybeSingle();
  return data as Post | null;
});
export async function getTestimonials() {
  if (!dbEnabled) return [];
  const {data} = await publicDb().from("testimonials").select("*").order("position").limit(12);
  return (data ?? []) as Testimonial[];
}
