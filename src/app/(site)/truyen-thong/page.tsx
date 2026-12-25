import { notFound } from "next/navigation";
import { ArrowLink, PageIntro, PostCards, Tabs } from "@/components/ui";
import { getPosts } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export const generateMetadata = pageMetadata("media");
const { path } = PAGES.media;

export default async function MediaPage({ searchParams }: PageProps<"/truyen-thong">) {
  const { loai, trang } = await searchParams;
  const videoOnly = loai === "video";
  const page = typeof trang === "string" && /^[1-9]\d{0,3}$/.test(trang) ? Number(trang) : 1;
  const { posts, pages } = await getPosts({ page, perPage: 12, videoOnly });
  if (page > pages) notFound();
  const href = (n: number) => {
    const query = new URLSearchParams({ ...(videoOnly && { loai: "video" }), ...(n > 1 && { trang: String(n) }) }).toString();
    return query ? `${path}?${query}` : path;
  };
  return (
    <>
      <PageIntro title="Truyền thông & YouTube" lead="Bản tin, chia sẻ kinh nghiệm và video từ cộng đồng doanh nhân." />
      <Tabs
        label="Loại nội dung"
        items={[
          { href: path, text: "Tất cả", active: !videoOnly },
          { href: `${path}?loai=video`, text: "Video YouTube", active: videoOnly },
        ]}
      />
      <PostCards posts={posts} />
      {pages > 1 && (
        <nav className="pager" aria-label="Phân trang">
          {page > 1 && <ArrowLink href={href(page - 1)}>Trang trước</ArrowLink>}
          <span>Trang {page} / {pages}</span>
          {page < pages && <ArrowLink href={href(page + 1)}>Trang sau</ArrowLink>}
        </nav>
      )}
    </>
  );
}
