"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { administratorIdentity, requireAdmin } from "@/lib/supabase";
import { audit } from "@/lib/server";
import { formText, uuid } from "@/lib/validation";
import type { ActionResult } from "@/lib/validation";

export type MfaResult = ActionResult & { factor?:string;qr?:string;secret?:string };
export async function enrollMfa():Promise<MfaResult>{
  const admin=await requireAdmin();
  const factors=await admin.db.auth.mfa.listFactors();
  if(factors.error)return {error:"Authenticator settings are unavailable."};
  for(const factor of factors.data.all.filter(x=>x.factor_type==="totp"&&x.status==="unverified")){
    await admin.db.auth.mfa.unenroll({factorId:factor.id});
  }
  const result=await admin.db.auth.mfa.enroll({factorType:"totp",friendlyName:`Khara Admin ${new Date().toISOString().slice(0,10)}`});
  if(result.error||result.data.type!=="totp")return {error:"Could not set up the authenticator. Try again in a moment."};
  const svg=result.data.totp.qr_code.replace(/^data:image\/svg\+xml[^,]*,/,"");
  const qr="data:image/svg+xml;base64,"+Buffer.from(svg).toString("base64");
  return {factor:result.data.id,qr,secret:result.data.totp.secret};
}
export async function verifyMfa(enrollment:boolean,_:ActionResult,form:FormData):Promise<ActionResult>{
  const admin=await administratorIdentity();
  if(!admin)redirect("/admin/login");
  const fields=z.object({factor:uuid,code:z.string().regex(/^\d{6}$/)}).safeParse({factor:formText(form,"factor"),code:formText(form,"code")});
  if(!fields.success)return {error:"Enter your six-digit authenticator code."};
  const result=await admin.db.auth.mfa.challengeAndVerify({factorId:fields.data.factor,code:fields.data.code});
  if(result.error)return {error:"The code was declined. Use the current code from your authenticator."};
  await audit(admin.id,enrollment?"mfa.enroll":"mfa.verify");
  if(!enrollment)redirect("/admin");
  revalidatePath("/admin/security");
  return {success:"Authenticator enabled."};
}
export async function removeMfa(_:ActionResult,form:FormData):Promise<ActionResult>{
  const admin=await requireAdmin();
  const factor=uuid.safeParse(formText(form,"factor"));
  if(!factor.success)return {error:"Invalid authenticator."};
  const result=await admin.db.auth.mfa.unenroll({factorId:factor.data});
  if(result.error)return {error:"The authenticator could not be removed."};
  await audit(admin.id,"mfa.remove");
  revalidatePath("/admin/security");
  return {success:"Authenticator removed."};
}
