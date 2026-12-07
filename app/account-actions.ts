"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCustomer, service } from "@/lib/supabase";
import { formFlag, formText, label, optionalPhone, password, passwordInput, urlField, uuid, visitAppointment } from "@/lib/validation";
import type { ActionResult } from "@/lib/validation";

export async function updateProfile(_:ActionResult,form:FormData):Promise<ActionResult> {
  const user=await requireCustomer("/account/settings");
  const parsed=z.object({name:label,phone:optionalPhone,avatar:urlField}).safeParse({name:formText(form,"name"),phone:formText(form,"phone"),avatar:formText(form,"avatar")});
  if(!parsed.success)return {error:parsed.error.issues[0].message};
  const {error}=await user.db.from("profiles").update({...parsed.data,notifications:formFlag(form,"notifications")}).eq("id",user.id);
  if(error)return {error:"Your profile could not be updated."};
  revalidatePath("/account");
  return {success:"Profile updated."};
}
export async function changePassword(_:ActionResult,form:FormData):Promise<ActionResult> {
  const user=await requireCustomer("/account/settings");
  const next=password.safeParse(passwordInput(form,"password"));
  if(!next.success||next.data!==passwordInput(form,"confirm"))return {error:"Use matching passwords with at least 10 characters."};
  const login=await user.db.auth.signInWithPassword({email:user.email,password:passwordInput(form,"current")});
  if(login.error)return {error:"The current password is incorrect."};
  const {error}=await user.db.auth.updateUser({password:next.data});
  return error?{error:"The password could not be updated."}:{success:"Password updated."};
}
export async function deletionRequest(_:ActionResult,form:FormData):Promise<ActionResult> {
  const user=await requireCustomer("/account/settings");
  if(formText(form,"confirmation")!=="DELETE")return {error:"Enter DELETE to request account deletion."};
  const {error}=await user.db.from("profiles").update({deletion_requested:true}).eq("id",user.id);
  if(error)return {error:"The request could not be saved."};
  revalidatePath("/account/settings");
  return {success:"Your account deletion request was recorded for the owner."};
}
export async function requestVisitChange(_:ActionResult,form:FormData):Promise<ActionResult> {
  const user=await requireCustomer("/account/visits");
  const id=uuid.safeParse(formText(form,"id"));
  const operation=formText(form,"operation");
  if(!id.success||!["cancel","reschedule"].includes(operation))return {error:"Invalid visit request."};
  const schedule=visitAppointment.safeParse({date:formText(form,"date"),time:formText(form,"time")});
  if(operation==="reschedule"&&!schedule.success)return {error:"Choose a new date and time in the future."};
  const {data}=await user.db.from("leads").select("status,details").eq("id",id.data).eq("user_id",user.id).eq("kind","visit").maybeSingle();
  if(!data||!["New","Confirmed","Rescheduled"].includes(data.status))return {error:"This visit cannot be changed."};
  const details=schedule.success&&operation==="reschedule"?{requested_date:schedule.data.date,requested_time:schedule.data.time}:{};
  const status=operation==="cancel"?"Cancellation Requested":"Reschedule Requested";
  const {data:updated,error}=await service().from("leads").update({status,details:{...data.details,...details},read_at:null}).eq("id",id.data).eq("user_id",user.id).eq("status",data.status).select("id").maybeSingle();
  if(error||!updated)return {error:"The request changed. Reload this page to see its latest status."};
  revalidatePath("/account/visits");
  return {success:"Your request is awaiting a response."};
}
