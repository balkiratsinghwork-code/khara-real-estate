import { getSettings } from "@/lib/data";
import { Breadcrumb, PageIntro } from "@/components/ui";
export const metadata={title:"Privacy Policy",alternates:{canonical:"/privacy-policy"}};
export default async function Page(){const s=await getSettings();return <><PageIntro label={s.name} title="Privacy policy"><Breadcrumb items={[{label:"Privacy policy"}]}/></PageIntro><section className="shell section-spacing"><p className="prose-text legal-copy">{s.privacy}</p></section></>;}
