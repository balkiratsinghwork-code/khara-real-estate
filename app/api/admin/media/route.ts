import { currentAdmin } from "@/lib/supabase";
import { sameOrigin } from "@/lib/server";
import { storeMedia } from "@/lib/media";
import { audit } from "@/lib/server";
export async function POST(request:Request) {
  if(!sameOrigin(request))return Response.json({error:"Request origin is invalid."},{status:403});
  const admin=await currentAdmin();
  if(!admin)return Response.json({error:"Administrator access is required."},{status:403});
  if(Number(request.headers.get("content-length"))>11*1024*1024)return Response.json({error:"Upload one file of up to 10 MB."},{status:413});
  const fields=await request.formData().catch(()=>null);
  const file=fields?.get("file");
  if(!(file instanceof File))return Response.json({error:"Choose a file to upload."},{status:400});
  try {
    const saved=await storeMedia(file,String(fields?.get("alt")||"").slice(0,160),fields?.get("public")==="on");
    await audit(admin.id,"media.upload",saved.id);
    return Response.json({url:saved.url,name:saved.name,alt:saved.alt,id:saved.id},{status:201});
  } catch(error) {return Response.json({error:error instanceof Error?error.message:"The file could not be uploaded."},{status:400});}
}
