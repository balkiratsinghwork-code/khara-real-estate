import type { MetadataRoute } from "next";
import { getLocations, origin } from "@/lib/data";
import { dbEnabled, publicDb } from "@/lib/supabase";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  const base=origin();
  const routes=["/","/properties","/buy","/rent","/commercial","/locations","/about","/contact","/blog","/privacy-policy","/terms"].map(path=>({url:base+path}));
  if(!dbEnabled)return routes;
  const db=publicDb();
  const [locations,properties,posts]=await Promise.all([getLocations(),db.from("properties").select("slug,updated_at").eq("demo",false).limit(1000),db.from("blog_posts").select("slug,updated_at").eq("demo",false).limit(1000)]);
  return [...routes,...locations.map(l=>({url:`${base}/locations/${l.slug}`})),...(properties.data??[]).map(p=>({url:`${base}/properties/${p.slug}`,lastModified:p.updated_at})),...(posts.data??[]).map(p=>({url:`${base}/blog/${p.slug}`,lastModified:p.updated_at}))];
}
