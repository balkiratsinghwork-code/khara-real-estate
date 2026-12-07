import { createClient } from "@supabase/supabase-js";
import { demoCategories, demoLocations, demoPosts, demoProperties } from "../lib/demo.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || !["localhost","127.0.0.1","::1","[::1]"].includes(new URL(url).hostname)) {
  throw new Error("Demo seed requires a local Supabase URL and local service role key.");
}
const db = createClient(url,key,{auth:{persistSession:false}});
const remove = process.argv.includes("--remove");
if (remove) {
  const published = await db.from("properties").update({publication:"archived"}).eq("demo",true);
  const posts = await db.from("blog_posts").delete().eq("demo",true);
  if (published.error || posts.error) throw new Error("Demo cleanup failed.");
  console.log("Archived fictional listings and removed fictional articles. Existing lead history was preserved.");
} else {
  const categories = await db.from("categories").upsert(demoCategories,{onConflict:"slug",ignoreDuplicates:true});
  const locations = await db.from("locations").upsert(demoLocations,{onConflict:"slug",ignoreDuplicates:true});
  if (categories.error || locations.error) throw new Error(categories.error?.message || locations.error?.message);
  const inventory = await db.from("properties").upsert(demoProperties,{onConflict:"slug",ignoreDuplicates:true});
  const posts = await db.from("blog_posts").upsert(demoPosts,{onConflict:"slug",ignoreDuplicates:true});
  if (inventory.error || posts.error) throw new Error(inventory.error?.message || posts.error?.message);
  console.log(`Seeded ${demoProperties.length} fictional listings and ${demoPosts.length} sample articles.`);
}
