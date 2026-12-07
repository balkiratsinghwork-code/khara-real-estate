import { currentAdmin, service } from "@/lib/supabase";
import { mediaBody, mediaReferenced } from "@/lib/media";
import type { MediaRecord } from "@/lib/media";
import { uuid } from "@/lib/validation";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!uuid.safeParse(id).success)return new Response(null,{status:404});
  try {
    const {data}=await service().from("media_library").select("*").eq("id",id).maybeSingle();
    const file=data as MediaRecord|null;
    if(!file)return new Response(null,{status:404});
    const visible=file.is_public||await mediaReferenced(`/api/media/${id}`,true);
    if(!visible&&!await currentAdmin())return new Response(null,{status:404});
    const content=await mediaBody(file);
    return new Response(content,{headers:{
      "Content-Type":file.mime,"Content-Disposition":file.mime==="application/pdf"?"attachment":"inline",
      "X-Content-Type-Options":"nosniff","Cache-Control":visible?"public, max-age=0, must-revalidate":"private, no-store","Content-Security-Policy":"default-src 'none'; sandbox",
    }});
  } catch {return new Response(null,{status:404});}
}
