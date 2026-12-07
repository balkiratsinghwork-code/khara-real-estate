import { sendOutbox } from "@/lib/email";
import { validBearer } from "@/lib/server";

export async function POST(request:Request) {
  if (!validBearer(request.headers.get("authorization"),process.env.EMAIL_RETRY_SECRET)) return Response.json({error:"Unauthorized"},{status:401});
  return Response.json(await sendOutbox());
}
