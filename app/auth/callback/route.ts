import { NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { dbEnabled, sessionDb } from "@/lib/supabase";
import { safeInternal } from "@/lib/domain";
import { origin } from "@/lib/data";

export async function GET(request:NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const token_hash = params.get("token_hash");
  const type = params.get("type");
  const next = safeInternal(params.get("next"),type==="recovery"?"/reset-password":"/account");
  if(dbEnabled && (code || token_hash)) {
    const db = await sessionDb();
    const result = code ? await db.auth.exchangeCodeForSession(code):
      type && ["email","signup","recovery","invite","magiclink","email_change"].includes(type) ?
      await db.auth.verifyOtp({token_hash:token_hash!,type:type as EmailOtpType}):null;
    if(result && !result.error) return NextResponse.redirect(new URL(next,origin()));
  }
  return NextResponse.redirect(new URL("/login?error=link",origin()));
}
