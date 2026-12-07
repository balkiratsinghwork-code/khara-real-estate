import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { Artwork, Eyebrow, TextLink } from "@/components/ui";
import { Hero, QuickSearch, Reveal, Testimonials } from "@/components/home-interactive";
import { PropertyCard } from "@/components/property-card";
import { featuredProperties, getCategories, getLocations, getPosts, getSettings, getTestimonials, inventoryStats } from "@/lib/data";
import { dayLabel, priceLabel } from "@/lib/domain";
export default async function Home() {
  const [settings,categories,locations,featured,stats,posts,testimonials]=await Promise.all([
    getSettings(),getCategories(),getLocations(),featuredProperties(),inventoryStats(),getPosts(3),getTestimonials(),
  ]);
  const achievements=settings.stats.split("\n").map(line=>line.split("|")).filter(parts=>parts.length===2 && parts.every(x=>x.trim()));
  const nameOf=(slug:string)=>categories.find(c=>c.slug===slug)?.name;
  return <>
    <Hero settings={settings} spotlights={featured.slice(0,3)}/>
    <QuickSearch categories={categories} locations={locations}/>
    {featured.length>0&&<section className="shell section-spacing featured-section">
      <div className="section-heading"><div><Eyebrow>THE KHARA COLLECTION</Eyebrow><h2>{settings.featuredTitle.split("\n").map((line,i)=>i===0?<span key={i}>{line}</span>:<em key={i}>{line}</em>)}</h2></div><TextLink href="/properties">View All Properties</TextLink></div>
      <Reveal className="property-grid">{featured.slice(0,3).map(p=><PropertyCard property={p} category={nameOf(p.category)} key={p.id}/>)}</Reveal>
    </section>}
    {categories.length>0&&<section className="category-section section-spacing"><div className="shell">
      <div className="section-heading"><div><Eyebrow>PROPERTY TYPES</Eyebrow><h2>{settings.categoriesTitle}</h2></div><TextLink href="/properties">Browse all properties</TextLink></div>
      <Reveal className="category-grid">{categories.map((c,index)=>{
        const count=stats.categories.find(row=>row.slug===c.slug)?.count ?? 0;
        return <Link href={`/properties?category=${c.slug}`} className={`editorial-tile ${index<3?"large":""}`} key={c.slug}>
          <Artwork media={{url:c.image||"/images/villa.webp",alt:""}}/><div className="tile-copy"><div><h3>{c.name}</h3><span>{count} {count===1?"property":"properties"}</span></div><span className="tile-arrow"><ArrowUpRight size={18}/></span></div>
        </Link>;
      })}</Reveal>
    </div></section>}
    <section className="editorial-about"><div className="about-image"><Artwork media={{url:settings.aboutImage,alt:"Contemporary house framed by a landscaped garden"}}/></div><div className="editorial-copy">
      <Eyebrow>ABOUT KHARA REAL ESTATE</Eyebrow><h2>{settings.aboutTitle.split("\n").map((line,i)=>i===0?<span key={i}>{line}</span>:<em key={i}>{line}</em>)}</h2><p>{settings.aboutBody}</p><TextLink href="/about">Discover Our Story</TextLink>
    </div></section>
    {locations.length>0&&<section className="shell section-spacing">
      <div className="section-heading"><div><Eyebrow>EXPLORE LOCATIONS</Eyebrow><h2>{settings.locationsTitle}</h2></div><TextLink href="/locations">View all locations</TextLink></div>
      <Reveal className="location-grid">{locations.slice(0,4).map(l=>{
        const statsRow=stats.locations.find(row=>row.slug===l.slug);
        const count=statsRow?.count??0;
        return <Link href={`/locations/${l.slug}`} className="editorial-tile location-tile" key={l.slug}><Artwork media={{url:l.image||"/images/house.webp",alt:""}}/><div className="tile-copy"><div><h3><MapPin size={18}/> {l.name}</h3><span>{count} {count===1?"property":"properties"}{statsRow?.starting&&` · From ${priceLabel(statsRow.starting)}`}</span></div><span className="tile-arrow"><ArrowUpRight size={17}/></span></div></Link>;
      })}</Reveal>
    </section>}
    {achievements.length>0&&<section className="stats-section"><div className="shell stats-grid">{achievements.map(([value,label])=><div key={label}><strong>{value}</strong><p>{label}</p></div>)}</div></section>}
    <Testimonials items={testimonials}/>
    {posts.length>0&&<section className="journal-section section-spacing">
      <div className="shell"><div className="section-heading"><div><Eyebrow>THE JOURNAL</Eyebrow><h2>Perspectives on property.</h2></div><TextLink href="/blog">Read the journal</TextLink></div>
        <Reveal className="journal-grid">{posts.map(post=><article key={post.slug}><Link href={`/blog/${post.slug}`} className="journal-image"><Artwork media={{url:post.image,alt:post.title}}/></Link><p className="journal-meta">{post.category} <span/> {dayLabel(post.published_at)}</p><h3><Link href={`/blog/${post.slug}`}>{post.title}</Link></h3><TextLink href={`/blog/${post.slug}`}>Read article</TextLink></article>)}</Reveal>
      </div>
    </section>}
    <section className="final-cta"><Artwork media={{url:settings.finalImage,alt:"Illuminated courtyard and pool"}} sizes="100vw"/><div className="shell">
      <Eyebrow>LET’S TALK PROPERTY</Eyebrow><h2>{settings.finalTitle}</h2><div className="hero-actions"><Link href="/properties" className="btn btn-gold">Explore Available Properties <ArrowRight size={17}/></Link><Link href="/contact" className="btn btn-ghost">Contact Our Team <ArrowUpRight size={17}/></Link></div>
    </div></section>
  </>;
}
