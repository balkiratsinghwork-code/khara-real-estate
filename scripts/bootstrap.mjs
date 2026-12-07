import { createClient } from "@supabase/supabase-js";
const { NEXT_PUBLIC_SUPABASE_URL:url, SUPABASE_SERVICE_ROLE_KEY:key, ADMIN_EMAIL:email, ADMIN_INITIAL_PASSWORD:password } = process.env;
if (!url || !key || !email || !password || password.length < 14) throw new Error("Configure Supabase, administrator email and an initial password of at least 14 characters.");
const db = createClient(url,key,{auth:{persistSession:false}});
const roles = await db.from("user_roles").select("user_id").limit(1);
if (roles.error) throw new Error(roles.error.message);
if (roles.data.length) {
  console.log("An administrator already exists. No changes made.");
} else {
  const result = await db.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{name:"Website Owner"}});
  if (result.error) throw new Error(result.error.message);
  const saved = await db.from("user_roles").insert({user_id:result.data.user.id,role:"owner"});
  if (saved.error) {
    await db.auth.admin.deleteUser(result.data.user.id);
    throw new Error(saved.error.message);
  }
  console.log("Administrator created. Remove ADMIN_INITIAL_PASSWORD from your configuration.");
}
