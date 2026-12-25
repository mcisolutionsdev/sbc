import { formatDate } from "@/lib/dates";
import { imageSrcSet, mediaUrl } from "@/lib/media";
import { youtubeEmbed, youtubeId } from "@/lib/youtube";

type Props = {
  post: {
    title: string;
    excerpt: string;
    /** HTML đã qua cleanContent. */
    content: string;
    youtubeUrl: string | null;
    day: string;
    cover: { fileName: string; width: number | null; height: number | null } | null;
  };
};

export function PostArticle({ post }: Props) {
  const video = post.youtubeUrl ? youtubeId(post.youtubeUrl) : null;
  const { cover } = post;
  return (
    <>
      <time className="mini" dateTime={post.day}>{formatDate(post.day)}</time>
      <h1>{post.title}</h1>
      <p className="lead">{post.excerpt}</p>
      {video ? (
        <div className="video lead-media">
          <iframe src={youtubeEmbed(video)} title={post.title} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
      ) : (
        cover && (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh đã có sẵn các cỡ từ lúc tải lên
          <img
            className="lead-media"
            src={mediaUrl(cover.fileName)}
            srcSet={imageSrcSet(cover.fileName, cover.width)}
            sizes="(max-width: 820px) 92vw, 760px"
            width={cover.width ?? undefined}
            height={cover.height ?? undefined}
            alt={post.title}
            fetchPriority="high"
          />
        )
      )}
      <div className="prose" dangerouslySetInnerHTML={{ __html: post.content }} />
    </>
  );
}
