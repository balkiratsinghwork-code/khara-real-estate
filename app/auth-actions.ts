"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentUser, dbEnabled, service, sessionDb } from "@/lib/supabase";
import { allowRate, clientIp } from "@/lib/server";
import { origin } from "@/lib/data";
import { safeInternal } from "@/lib/domain";
import { email, formFlag, formText, label, optionalPhone, password, passwordInput } from "@/lib/validation";
import type { ActionResult } from "@/lib/validation";

export async function authenticate(mode: string, _:ActionResult, form:FormData): Promise<ActionResult> {
  if (!dbEnabled) return {error:"Account service is temporarily unavailable."};
  const db = await sessionDb();
  if (mode==="reset") {
    const pass = password.safeParse(passwordInput(form,"password"));
    if(!pass.success || pass.data!==passwordInput(form,"confirm")) return {error:"Use matching passwords of at least 10 characters."};
    if (!(await currentUser())) return {error:"This recovery session has expired. Request another password reset."};
    const {error} = await db.auth.updateUser({password:pass.data});
    if(error) return {error:"The password could not be updated. Request a new recovery link."};
    redirect("/account?updated=password");
  }
  const mail = email.safeParse(formText(form,"email"));
  if(!mail.success) return {error:mail.error.issues[0].message};
  const ip = await clientIp();
  if(!(await allowRate("auth-ip",ip,40,900)) || !(await allowRate("auth-email",mail.data,10,900))) return {error:"Too many attempts. Please try again later."};
  if (mode==="forgot") {
    await db.auth.resetPasswordForEmail(mail.data,{redirectTo:origin()+"/auth/callback?next=%2Freset-password"});
    return {success:"If an account exists for this address, a password reset link will be sent when email is available."};
  }
  const pass = password.safeParse(passwordInput(form,"password"));
  if(!pass.success) return {error:mode==="signup"?pass.error.issues[0].message:"Unable to sign in with these credentials."};
  if(mode==="signup") {
    const fields = z.object({name:label,phone:optionalPhone}).safeParse({name:formText(form,"name"),phone:formText(form,"phone")});
    if(!fields.success) return {error:fields.error.issues[0].message};
    if(pass.data!==passwordInput(form,"confirm")) return {error:"Passwords must match."};
    if(!formFlag(form,"terms")) return {error:"Accept the terms to create an account."};
    const next = safeInternal(formText(form,"next"));
    const created = await db.auth.signUp({email:mail.data,password:pass.data,options:{
      emailRedirectTo:`${origin()}/auth/callback?next=${encodeURIComponent(next)}`,
      data:{...fields.data,terms_accepted:new Date().toISOString()},
    }});
    if(created.error) return {error:"Account creation is unavailable right now. Check the details or try signing in."};
    if(created.data.session) redirect(next);
    return {success:"Check your email for a verification link. Once verified, you can sign in."};
  }
  const {data,error} = await db.auth.signInWithPassword({email:mail.data,password:pass.data});
  if(error || !data.user) return {error:"Unable to sign in with these credentials. Verify your email if you recently registered."};
  const profile = await db.from("profiles").select("active").eq("id",data.user.id).maybeSingle();
  if(!profile.data?.active) {
    await db.auth.signOut();
    return {error:"This account is unavailable. Contact our team for help."};
  }
  if(mode==="admin") {
    const role = await service().from("user_roles").select("role").eq("user_id",data.user.id).maybeSingle();
    if(!role.data) {
      await db.auth.signOut();
      return {error:"Unable to sign in to the administration portal."};
    }
    const assurance=await db.auth.mfa.getAuthenticatorAssuranceLevel();
    redirect(assurance.data?.nextLevel==="aal2"?"/admin/verify":"/admin");
  }
  redirect(safeInternal(formText(form,"next")));
}
export async function logout(form:FormData) {
  if(dbEnabled) await (await sessionDb()).auth.signOut({scope:"local"});
  redirect(formText(form,"from")==="admin"?"/admin/login":"/");
}
export async function googleSignIn(form:FormData) {
  if(!dbEnabled || process.env.GOOGLE_AUTH_ENABLED!=="true") redirect("/login");
  const db = await sessionDb();
  const next = safeInternal(formText(form,"next"));
  const result = await db.auth.signInWithOAuth({provider:"google",options:{redirectTo:`${origin()}/auth/callback?next=${encodeURIComponent(next)}`}});
  redirect(result.data.url ?? "/login?error=oauth");
}
