import { notFound } from "next/navigation";
import { getLocations } from "@/lib/data";
import type { Params } from "@/lib/data";
import { Catalog } from "@/components/catalog";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const found=(await getLocations()).find(l=>l.slug===slug);
  return found?{title:`Properties in ${found.name}`,description:found.description,alternates:{canonical:`/locations/${slug}`}}:{};
}
export default async function Page({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Params>}) {
  const {slug}=await params;
  const loc=(await getLocations()).find(l=>l.slug===slug);
  if(!loc)notFound();
  return <Catalog params={await searchParams} fixed={{location:slug}} path={`/locations/${slug}`} title={`Properties in ${loc.name}`} description={loc.description}/>;
}
