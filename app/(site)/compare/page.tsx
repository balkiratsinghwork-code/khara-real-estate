import { Breadcrumb, PageIntro } from "@/components/ui";
import { PropertySelections } from "@/components/property-selections";
export const metadata={title:"Compare",robots:{index:false,follow:true}};
export default function Page(){return <><PageIntro label="Compare" title="Compare properties."><Breadcrumb items={[{label:"Compare"}]}/></PageIntro><section className="shell section-spacing"><PropertySelections mode="compare"/></section></>;}
