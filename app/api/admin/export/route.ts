import { csvCell } from "@/lib/domain";
import { currentAdmin, service } from "@/lib/supabase";
import { audit } from "@/lib/server";
import { uuid } from "@/lib/validation";
export async function GET(request:Request) {
  const admin=await currentAdmin();
  if(!admin)return Response.json({error:"Administrator access is required."},{status:403});
  const url=new URL(request.url);
  const kind=url.searchParams.get("kind")||"inquiry";
  if(!["inquiry","contact","visit"].includes(kind))return Response.json({error:"Invalid record type."},{status:400});
  const keys=["reference","name","email","phone","category","subject","message","status","created_at"] as const;
  const db=service();
  const id=url.searchParams.get("id");
  if(id&&!uuid.safeParse(id).success)return Response.json({error:"Invalid record."},{status:400});
  const rows:string[]=[keys.join(",")];
  for(let page=0;page<20;page++){
    let query=db.from("leads").select(keys.join(",")).eq("kind",kind).order("created_at",{ascending:false}).order("id").range(page*500,page*500+499);
    if(id)query=query.eq("id",id);
    const {data,error}=await query;
    if(error)return Response.json({error:"Export unavailable."},{status:503});
    rows.push(...data.map(row=>keys.map(key=>csvCell((row as unknown as Record<string,unknown>)[key])).join(",")));
    if(data.length<500)break;
  }
  await audit(admin.id,"lead.export",kind);
  return new Response(rows.join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="khara-${kind}.csv"`,"Cache-Control":"no-store"}});
}
