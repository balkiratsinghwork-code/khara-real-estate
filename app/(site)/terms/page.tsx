import { getSettings } from "@/lib/data";
import { Breadcrumb, PageIntro } from "@/components/ui";
export const metadata={title:"Terms and Conditions",alternates:{canonical:"/terms"}};
export default async function Page(){const s=await getSettings();return <><PageIntro label={s.name} title="Terms and conditions"><Breadcrumb items={[{label:"Terms"}]}/></PageIntro><section className="shell section-spacing"><p className="prose-text legal-copy">{s.terms}</p></section></>;}
