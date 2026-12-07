import { Catalog } from "@/components/catalog";
import type { Params } from "@/lib/data";
export const metadata={title:"Properties",alternates:{canonical:"/properties"}};
export default async function Page({searchParams}:{searchParams:Promise<Params>}) {return <Catalog params={await searchParams}/>;}
