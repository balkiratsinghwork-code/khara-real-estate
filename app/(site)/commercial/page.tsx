import { Catalog } from "@/components/catalog";
import type { Params } from "@/lib/data";
export const metadata={title:"Commercial Property",alternates:{canonical:"/commercial"}};
export default async function Page({searchParams}:{searchParams:Promise<Params>}) {return <Catalog params={await searchParams} fixed={{sector:"commercial"}} path="/commercial" title="Space to do business." description="Explore offices, showrooms and industrial properties for sale or rent."/>;}
