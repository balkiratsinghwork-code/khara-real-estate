import { Breadcrumb, PageIntro } from "@/components/ui";
import { PropertySelections } from "@/components/property-selections";
export const metadata={title:"Wishlist",robots:{index:false,follow:true}};
export default function Page(){return <><PageIntro label="Wishlist" title="Your saved properties."><Breadcrumb items={[{label:"Wishlist"}]}/></PageIntro><section className="shell section-spacing"><PropertySelections mode="wishlist"/></section></>;}
