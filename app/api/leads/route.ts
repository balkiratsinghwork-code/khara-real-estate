import { after } from "next/server";
import { getSettings, origin } from "@/lib/data";
import { ownerEmail, sendOutbox } from "@/lib/email";
import { allowRate, clientIp, sameOrigin } from "@/lib/server";
import { currentUser, dbEnabled, service } from "@/lib/supabase";
import { leadSchema, visitAppointment } from "@/lib/validation";

export async function POST(request:Request) {
  if(!sameOrigin(request)) return Response.json({error:"Request origin is invalid."},{status:403});
  if(!dbEnabled) return Response.json({error:"Our submission service is temporarily unavailable."},{status:503});
  if (Number(request.headers.get("content-length")) > 16000) return Response.json({error:"The submission is too large."},{status:413});
  const parsed = leadSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success) return Response.json({error:parsed.error.issues[0]?.message ?? "Check your information."},{status:400});
  const data = parsed.data;
  if(data.kind==="visit" && !visitAppointment.safeParse({date:data.date,time:data.time}).success) {
    return Response.json({error:"Choose a visit date and time in the future."},{status:400});
  }
  const ip = await clientIp();
  const [ipOk,emailOk,user,settings,recipient] = await Promise.all([
    allowRate("lead-ip",ip,35,3600),allowRate("lead-email",data.email,10,3600),currentUser(),getSettings(),ownerEmail(),
  ]);
  if(!ipOk || !emailOk) return Response.json({error:"Too many requests. Please try again later."},{status:429});
  const details = data.kind==="visit" ? {date:data.date,time:data.time,visitors:data.visitors} :
    data.kind==="inquiry" ? {budget:data.budget,method:data.method,preferred:data.preferred} : {};
  const {data:saved,error} = await service().rpc("submit_lead",{
    p_data:{...data,user_id:user?.id ?? null,details,category:data.kind==="visit"?"Property Visit":data.category},
    p_owner:recipient,p_brand:settings.name,p_origin:origin(),
  }).single<{lead_id:string;reference:string}>();
  if(error || !saved) return Response.json({error:error?.message.includes("Listing is unavailable")?
    "This property is currently unable to accept requests.":"Your request could not be saved. Please try again."},{status:error?.message.includes("Listing is unavailable")?409:503});
  after(async()=>{ await sendOutbox({lead:saved.lead_id}); });
  return Response.json({reference:saved.reference,success:"Your request has been received."},{status:201});
}
