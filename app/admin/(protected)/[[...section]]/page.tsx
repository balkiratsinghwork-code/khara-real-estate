import { notFound } from "next/navigation";
import { Inventory, PropertyEditor, PropertyPreview } from "@/components/admin-property";
import { Customers, EmailSettings, Inbox, JournalManager, MediaLibrary, Overview, Security, Taxonomy, Website } from "@/components/admin-pages";
import type { Params } from "@/lib/data";
import type { Category, Location, Property } from "@/lib/domain";
import { requireAdmin, service } from "@/lib/supabase";
import { uuid } from "@/lib/validation";
export default async function Page({params,searchParams}:{params:Promise<{section?:string[]}>;searchParams:Promise<Params>}) {
  await requireAdmin();
  const [route,query]=await Promise.all([params,searchParams]);
  const parts=route.section??[];
  const section=parts[0]||"";
  if(section==="properties"){
    if(parts.length===1)return <Inventory params={query}/>;
    const create=parts[1]==="new"&&parts.length===2;
    const edit=parts.length===3&&["edit","preview"].includes(parts[2])&&uuid.safeParse(parts[1]).success;
    if(!create&&!edit)notFound();
    const db=service();
    const [categories,locations,p]=await Promise.all([
      db.from("categories").select("*").order("position"),db.from("locations").select("*").order("position"),
      edit?db.from("properties").select("*").eq("id",parts[1]).maybeSingle():Promise.resolve({data:null}),
    ]);
    if(edit&&!p.data)notFound();
    if(parts[2]==="preview")return <PropertyPreview property={p.data as Property}/>;
    return <PropertyEditor property={(p.data??undefined) as Property|undefined} categories={(categories.data??[]) as Category[]} locations={(locations.data??[]) as Location[]} afterSave={query.saved==="1"}/>;
  }
  if(parts.length>1)notFound();
  if(!section)return <Overview/>;
  if(section==="analytics")return <Overview analytics/>;
  if(section==="categories"||section==="locations")return <Taxonomy table={section}/>;
  if(section==="inquiries")return <Inbox kind="inquiry" params={query}/>;
  if(section==="messages")return <Inbox kind="contact" params={query}/>;
  if(section==="visits")return <Inbox kind="visit" params={query}/>;
  if(section==="users")return <Customers params={query}/>;
  if(section==="media")return <MediaLibrary params={query}/>;
  if(section==="content"||section==="settings")return <Website global={section==="settings"}/>;
  if(section==="blog")return <JournalManager/>;
  if(section==="email-settings")return <EmailSettings/>;
  if(section==="security")return <Security/>;
  notFound();
}
