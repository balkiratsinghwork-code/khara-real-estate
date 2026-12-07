import { requireAdmin, service } from "@/lib/supabase";
import { AdminShell } from "@/components/admin-shell";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
export default async function AdminLayout({children}:{children:React.ReactNode}) {
  const admin=await requireAdmin();
  const db=service();
  const [inquiries,messages]=await Promise.all(["inquiry","contact"].map(kind=>db.from("leads").select("id",{head:true,count:"exact"}).eq("kind",kind).is("read_at",null)));
  return <AdminShell name={admin.profile.name||"Administrator"} unread={{inquiries:inquiries.count??0,messages:messages.count??0}}>{children}</AdminShell>;
}
