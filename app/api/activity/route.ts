import { sameOrigin, allowRate, clientIp } from "@/lib/server";
import { currentUser, dbEnabled, service } from "@/lib/supabase";
import { uuid } from "@/lib/validation";

export async function POST(request:Request) {
  if(!sameOrigin(request)) return new Response(null,{status:403});
  if(!dbEnabled) return new Response(null,{status:503});
  const body = await request.json().catch(()=>null);
  const property = uuid.safeParse(body?.id);
  if(!property.success) return new Response(null,{status:400});
  const ip = await clientIp();
  if(!await allowRate("property-view",ip,180,3600)) return new Response(null,{status:429});
  const user = await currentUser();
  const {error} = await service().rpc("record_view",{p_property:property.data,p_user:user?.id ?? null});
  return new Response(null,{status:error?503:204});
}
