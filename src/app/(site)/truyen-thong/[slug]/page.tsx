import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { PostArticle } from "@/components/PostArticle";
import { Breadcrumbs, PostCards, SectionHeading } from "@/components/ui";
import { getPost, getPosts } from "@/lib/queries";
import { articleLd, buildMetadata, postImage } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/truyen-thong/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return { title: "Không tìm thấy bài viết" };
  return buildMetadata({
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt,
    path: `/truyen-thong/${post.slug}`,
    image: postImage(post),
    article: post,
  });
}

export default async function PostPage({ params }: PageProps<"/truyen-thong/[slug]">) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const { posts } = await getPosts({ perPage: 4 });
  const others = posts.filter((p) => p.id !== post.id).slice(0, 3);
  return (
    <>
      <article className="article">
        <Breadcrumbs parent="media" current={post.title} path={`/truyen-thong/${post.slug}`} />
        <PostArticle post={post} />
        <JsonLd data={articleLd(post)} />
      </article>
      {others.length > 0 && (
        <>
          <SectionHeading title="Bài khác" href={PAGES.media.path} linkLabel="Xem bản tin" />
          <PostCards posts={others} />
        </>
      )}
    </>
  );
}
