import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, PostCards, SectionHeading } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { getPost, getPosts } from "@/lib/queries";
import { articleLd, buildMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";
import { youtubeId } from "@/lib/youtube";

export async function generateMetadata({ params }: PageProps<"/truyen-thong/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return { title: "Không tìm thấy bài viết" };
  return buildMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/truyen-thong/${post.slug}`,
    image: `/og/truyen-thong/${post.slug}`,
    article: post,
  });
}

export default async function PostPage({ params }: PageProps<"/truyen-thong/[slug]">) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const { posts } = await getPosts({ perPage: 4 });
  const others = posts.filter((p) => p.id !== post.id).slice(0, 3);
  const video = post.youtubeUrl ? youtubeId(post.youtubeUrl) : null;
  return (
    <>
      <article className="article">
        <Breadcrumbs parent="media" current={post.title} path={`/truyen-thong/${post.slug}`} />
        <time className="mini" dateTime={post.day}>{formatDate(post.day)}</time>
        <h1>{post.title}</h1>
        <p className="lead">{post.excerpt}</p>
        {video && (
          <div className="video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video}`}
              title={post.title}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
        <div className="prose">
          {post.content.split(/\n{2,}/).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        </div>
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
