import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { getLocations, inventoryStats } from "@/lib/data";
import { priceLabel } from "@/lib/domain";
import { Artwork, Breadcrumb, EmptyState, PageIntro } from "@/components/ui";
export const metadata={title:"Locations",alternates:{canonical:"/locations"}};
export default async function Page() {
  const [locations,stats]=await Promise.all([getLocations(),inventoryStats()]);
  return <><PageIntro label="Explore North India" title="Places to call home." description="Browse our portfolio by city and discover what’s available in each location."><Breadcrumb items={[{label:"Locations"}]}/></PageIntro>
    <section className="shell section-spacing">{locations.length?<div className="location-grid">{locations.map(l=>{
      const row=stats.locations.find(i=>i.slug===l.slug);
      return <Link className="editorial-tile location-tile" href={`/locations/${l.slug}`} key={l.slug}><Artwork media={{url:l.image||"/images/house.webp",alt:""}}/><div className="tile-copy"><div><h3><MapPin size={17}/>{l.name}</h3><span>{row?.count??0} properties{row?.starting&&` · From ${priceLabel(row.starting)}`}</span></div><span className="tile-arrow"><ArrowUpRight size={16}/></span></div></Link>;
    })}</div>:<EmptyState title="Locations are being prepared" href="/properties">Browse all currently available properties.</EmptyState>}</section></>;
}
