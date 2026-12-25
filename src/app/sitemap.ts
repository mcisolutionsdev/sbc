import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/queries";
import { absoluteUrl, PAGES } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { events, posts } = await getSitemapEntries();
  return [
    ...Object.values(PAGES).map(({ path }) => ({ url: absoluteUrl(path) })),
    ...events.map((e) => ({ url: absoluteUrl(`/su-kien/${e.slug}`), lastModified: e.updatedAt })),
    ...posts.map((p) => ({ url: absoluteUrl(`/truyen-thong/${p.slug}`), lastModified: p.updatedAt })),
  ];
}
