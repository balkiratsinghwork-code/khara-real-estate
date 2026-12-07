import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { origin } from "./data";
import { service } from "./supabase";

export async function allowRate(scope: string, identity: string, limit: number, seconds: number) {
  const hashed = createHash("sha256").update(identity).digest("hex");
  const {data,error} = await service().rpc("take_rate_limit",{p_scope:scope,p_identity:hashed,p_limit:limit,p_seconds:seconds});
  return !error && data === true;
}
export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
}
export function sameOrigin(req: Request) {
  const sent = req.headers.get("origin");
  return sent === new URL(req.url).origin || sent === origin() || Boolean(sent && process.env.PREVIEW_ORIGIN && sent===new URL(process.env.PREVIEW_ORIGIN).origin) ||
    (!sent && req.headers.get("sec-fetch-site") === "same-origin");
}
export function validBearer(value: string | null, secret: string | undefined) {
  if (!value || !secret) return false;
  const expected = Buffer.from("Bearer "+secret);
  const actual = Buffer.from(value);
  return expected.length === actual.length && timingSafeEqual(expected,actual);
}
export async function audit(actor: string, action: string, target?: string) {
  await service().from("admin_audit_logs").insert({actor_id:actor,action,target});
}
