import "server-only";
import { getSettings } from "./data";
import type { Outbox } from "./domain";
import { emailTemplate } from "./email-template";
import { service } from "./supabase";

export async function ownerEmail() {
  const {data} = await service().from("private_settings").select("value").eq("key","notifications").maybeSingle();
  return typeof data?.value?.email === "string" && data.value.email ? data.value.email : process.env.ADMIN_NOTIFICATION_EMAIL || null;
}
export async function sendOutbox(options: {lead?:string;email?:string}={}) {
  const db = service();
  const {data,error} = await db.rpc("claim_email",{p_lead:options.lead??null,p_email:options.email??null,p_limit:options.lead?10:25});
  if (error) return {processed:0,sent:0};
  const items = (data ?? []) as Outbox[];
  if (!items.length) return {processed:0,sent:0};
  const [settings,notification] = await Promise.all([getSettings(),ownerEmail()]);
  const sent = await Promise.all(items.map(async item=>{
    const recipient = item.variant==="owner"?(notification || item.recipient):item.recipient;
    let status = "unconfigured";
    let provider: string | null = null;
    let failure: string | null = null;
    if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM && recipient) {
      status="failed";
      try {
        const response = await fetch("https://api.resend.com/emails",{
          method:"POST",
          headers:{"Authorization":`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json","Idempotency-Key":item.id},
          body:JSON.stringify({from:process.env.EMAIL_FROM,to:[recipient],subject:item.subject,text:item.body,
            html:emailTemplate(settings.name,item.subject,item.body),reply_to:item.reply_to??undefined}),
          signal:AbortSignal.timeout(8000),
        });
        if (response.ok) {
          const result: {id?:string} = await response.json();
          provider=result.id ?? null;
          status="sent";
        } else failure=`Provider returned HTTP ${response.status}`;
      } catch { failure="Email provider request failed or timed out."; }
    } else failure="Owner recipient or email provider configuration is missing.";
    await db.rpc("finish_email",{p_id:item.id,p_attempt:item.attempts,p_status:status,p_provider:provider,p_failure:failure,
      p_retry:status==="unconfigured"?3600:Math.min(3600,60*2**item.attempts)});
    return status==="sent" ? 1 : 0;
  }));
  return {processed:items.length,sent:sent.reduce<number>((a,b)=>a+b,0)};
}
