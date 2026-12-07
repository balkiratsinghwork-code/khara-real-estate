import Markdown from "react-markdown";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/lib/data";
import { dayLabel, safeUrl } from "@/lib/domain";
import { Artwork, Breadcrumb, Eyebrow, TextLink } from "@/components/ui";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  const post=await getPost((await params).slug);
  return post?{title:post.seo_title||post.title,description:post.seo_description||post.summary,alternates:{canonical:`/blog/${post.slug}`},openGraph:{images:[post.image||"/images/house.webp"]}}:{};
}
export default async function Page({params}:{params:Promise<{slug:string}>}) {
  const post=await getPost((await params).slug);
  if(!post)notFound();
  const related=(await getPosts(5)).filter(x=>x.slug!==post.slug).slice(0,3);
  const reading=Math.max(1,Math.ceil(post.body.trim().split(/\s+/).length/220));
  return <article className="shell article-page"><Breadcrumb items={[{label:"Journal",href:"/blog"},{label:post.title}]}/><Eyebrow>{post.category}</Eyebrow><h1>{post.title}</h1><p className="article-meta">{post.author} · {dayLabel(post.published_at)} · {reading} min read</p>
    <div className="article-image"><Artwork media={{url:post.image||"/images/house.webp",alt:post.title}} priority sizes="100vw"/></div>
    <div className="article-prose"><p className="article-dek">{post.summary}</p><Markdown skipHtml allowedElements={["p","h2","h3","h4","strong","em","a","ul","ol","li","blockquote","code","pre","hr","br"]} unwrapDisallowed urlTransform={value=>safeUrl(value)?value:""}>{post.body}</Markdown><TextLink href="/contact">Talk to our property team</TextLink>
    {related.length>0&&<section className="article-related"><h2>Related articles</h2>{related.map(x=><TextLink key={x.slug} href={`/blog/${x.slug}`}>{x.title}</TextLink>)}</section>}</div>
  </article>;
}
