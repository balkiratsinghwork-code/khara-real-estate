import { Catalog } from "@/components/catalog";
import type { Params } from "@/lib/data";
export const metadata={title:"Properties for Rent",alternates:{canonical:"/rent"}};
export default async function Page({searchParams}:{searchParams:Promise<Params>}) {return <Catalog params={await searchParams} fixed={{type:"rent"}} path="/rent" title="Properties for rent."/>;}
