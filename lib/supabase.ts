import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Profile } from "./domain";

export const dbEnabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const connection = () => [process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!] as const;
const auth = {persistSession:false, autoRefreshToken:false};
export const publicDb = () => createClient(...connection(), {auth});
export const service = () => {
  if (!dbEnabled || !process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Database configuration is incomplete.");
  return createClient(connection()[0], process.env.SUPABASE_SERVICE_ROLE_KEY, {auth});
};
export async function sessionDb() {
  const jar = await cookies();
  return createServerClient(...connection(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        try { values.forEach(({name,value,options}) => jar.set(name,value,{...options,httpOnly:true,secure:process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") || options.secure})); } catch { /* Server components use the refreshed proxy cookies. */ }
      },
    },
  });
}
export const currentUser = cache(async () => {
  if (!dbEnabled) return null;
  const db = await sessionDb();
  const { data: {user} } = await db.auth.getUser();
  if (!user) return null;
  const {data} = await db.from("profiles").select("*").eq("id",user.id).maybeSingle();
  if (!data?.active) return null;
  return {id:user.id,email:user.email ?? "", profile:data as Profile, db};
});
export const administratorIdentity = cache(async () => {
  const user = await currentUser();
  if (!user) return null;
  const {data} = await service().from("user_roles").select("role").eq("user_id",user.id).maybeSingle();
  return data ? {...user,role:data.role as "owner"|"admin"} : null;
});
export const currentAdmin = cache(async () => {
  const admin = await administratorIdentity();
  if (!admin) return null;
  const {data,error}=await admin.db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || (data.nextLevel==="aal2" && data.currentLevel!=="aal2")) return null;
  return admin;
});
export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) redirect(await administratorIdentity()?"/admin/verify":"/admin/login");
  return admin;
}
export async function requireCustomer(next="/account") {
  const user = await currentUser();
  if (!user) redirect("/login?next=" + encodeURIComponent(next));
  return user;
}
