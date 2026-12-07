import { Catalog } from "@/components/catalog";
import type { Params } from "@/lib/data";
export const metadata={title:"Properties for Sale",alternates:{canonical:"/buy"}};
export default async function Page({searchParams}:{searchParams:Promise<Params>}) {return <Catalog params={await searchParams} fixed={{type:"buy"}} path="/buy" title="Properties for sale."/>;}
