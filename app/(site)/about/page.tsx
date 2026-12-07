import { getSettings } from "@/lib/data";
import { Artwork, Breadcrumb, Eyebrow, PageIntro, TextLink } from "@/components/ui";
export const metadata={title:"About Us",alternates:{canonical:"/about"}};
export default async function Page() {
  const s=await getSettings();
  return <><PageIntro title={s.aboutTitle.replaceAll("\n"," ")} label={s.name}><Breadcrumb items={[{label:"About us"}]}/></PageIntro>
    <section className="shell section-spacing about-page"><div className="about-page-image"><Artwork media={{url:s.aboutImage,alt:"Contemporary home with mature landscaping"}}/></div>
      <div><Eyebrow>Our approach</Eyebrow><h2>Property, approached personally.</h2><p className="prose-text">{s.aboutPageBody}</p><TextLink href="/contact">Speak to our team</TextLink></div></section></>;
}
