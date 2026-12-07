import Link from "next/link";
import { getPosts } from "@/lib/data";
import { dayLabel } from "@/lib/domain";
import { Artwork, Breadcrumb, EmptyState, PageIntro, TextLink } from "@/components/ui";
export const metadata={title:"The Journal",alternates:{canonical:"/blog"}};
export default async function Page({searchParams}:{searchParams:Promise<{category?:string}>}) {
  const [all,filters]=await Promise.all([getPosts(),searchParams]);
  const options=[...new Set(all.map(post=>post.category))];
  const posts=filters.category?all.filter(post=>post.category===filters.category):all;
  return <><PageIntro title="The Khara Journal." label="Property perspectives" description="Guides on buying, finance, architecture and the places we call home."><Breadcrumb items={[{label:"Journal"}]}/></PageIntro>
    <section className="shell section-spacing">{options.length>0&&<nav aria-label="Journal categories" className="filter-chips journal-categories"><Link href="/blog">All articles</Link>{options.map(category=><Link key={category} href={`/blog?category=${encodeURIComponent(category)}`}>{category}</Link>)}</nav>}
      {posts.length?<div className="journal-grid">{posts.map(post=><article key={post.slug}><Link href={`/blog/${post.slug}`} className="journal-image"><Artwork media={{url:post.image||"/images/house.webp",alt:post.title}}/></Link><p className="journal-meta">{post.category} <span/> {dayLabel(post.published_at)}</p><h3><Link href={`/blog/${post.slug}`}>{post.title}</Link></h3><p>{post.summary}</p><TextLink href={`/blog/${post.slug}`}>Read article</TextLink></article>)}</div>:<EmptyState title="No published articles" href="/blog" label="View the journal">Check back for the latest property guides.</EmptyState>}
    </section></>;
}
