import { z } from "zod";
import { propertySet } from "@/lib/data";
import { sameOrigin } from "@/lib/server";
import { currentUser } from "@/lib/supabase";
import { uuid } from "@/lib/validation";
const bodySchema = z.discriminatedUnion("action",[
  z.object({action:z.literal("toggle"),id:uuid,saved:z.boolean()}),
  z.object({action:z.literal("merge"),ids:z.array(uuid).max(60)}),
]);
export async function GET(request:Request) {
  const ids = new URL(request.url).searchParams.getAll("id").filter(id=>uuid.safeParse(id).success).slice(0,60);
  return Response.json(await propertySet(ids));
}
export async function POST(request:Request) {
  if(!sameOrigin(request)) return Response.json({error:"Request origin is invalid."},{status:403});
  const user = await currentUser();
  if(!user) return Response.json({error:"Sign in to sync your wishlist."},{status:401});
  const result = bodySchema.safeParse(await request.json().catch(()=>null));
  if(!result.success) return Response.json({error:"Invalid wishlist selection."},{status:400});
  const values = result.data;
  const insert = values.action==="merge" ?
    (await propertySet([...new Set(values.ids)])).map(p=>({user_id:user.id,property_id:p.id})):
    [{user_id:user.id,property_id:values.id}];
  const query = values.action==="toggle" && !values.saved ?
    await user.db.from("wishlists").delete().eq("user_id",user.id).eq("property_id",values.id) :
    insert.length ? await user.db.from("wishlists").upsert(insert,{onConflict:"user_id,property_id",ignoreDuplicates:true}) : {error:null};
  if(query.error) return Response.json({error:"Your wishlist could not be updated."},{status:409});
  return Response.json({ok:true});
}
