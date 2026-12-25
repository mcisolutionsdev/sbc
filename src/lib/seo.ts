import type { Metadata } from "next";
import { clubContact } from "./club-contact";
import { isoVn } from "./dates";
import { mediaUrl, shareName } from "./media";
import type { EventView } from "./queries";
import { absoluteUrl, PAGES, SITE_NAME, type PageKey } from "./site";

type Input = { title: string; description: string; path: string; image: string; article?: { publishedAt: Date; modifiedAt: Date } };

export function buildMetadata({ title, description, path, image, article }: Input): Metadata {
  const url = absoluteUrl(path);
  const images = [{ url: absoluteUrl(image), width: 1200, height: 630, alt: title }];
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title, description, url, images,
      siteName: SITE_NAME,
      locale: "vi_VN",
      ...(article
        ? { type: "article", publishedTime: isoVn(article.publishedAt), modifiedTime: isoVn(article.modifiedAt) }
        : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export const pageMetadata = (key: PageKey) => () => {
  const { title, description, path } = PAGES[key];
  return buildMetadata({ title, description, path, image: `/og/${key}` });
};

const organizationId = () => `${absoluteUrl("/")}/#organization`;

const contactPoint = () => {
  const contact = clubContact();
  if (!contact) return {};
  const { name, phone, email } = contact;
  return {
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      name,
      ...(phone && { telephone: phone.href.replace("tel:", "") }),
      ...(email && { email }),
      areaServed: "VN",
      availableLanguage: "vi",
    },
  };
};

export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": organizationId(),
      name: SITE_NAME,
      alternateName: "Câu lạc bộ doanh nhân SBC Đại Việt",
      url: absoluteUrl("/"),
      logo: absoluteUrl("/logo.png"),
      description: PAGES.home.description,
      parentOrganization: { "@type": "Organization", name: "SBC Việt Nam" },
      ...contactPoint(),
    },
    { "@type": "WebSite", url: absoluteUrl("/"), name: SITE_NAME, inLanguage: "vi", publisher: { "@id": organizationId() } },
  ],
});

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
});

export const eventLd = (e: EventView, description: string) => {
  const url = absoluteUrl(`/su-kien/${e.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description,
    url,
    image: absoluteUrl(`/og/su-kien/${e.slug}`),
    startDate: isoVn(e.startsAt),
    endDate: isoVn(e.endsAt),
    eventStatus: `https://schema.org/${e.cancelledAt ? "EventCancelled" : "EventScheduled"}`,
    eventAttendanceMode: `https://schema.org/${e.isOnline ? "Online" : "Offline"}EventAttendanceMode`,
    location: e.isOnline
      ? { "@type": "VirtualLocation", url }
      : { "@type": "Place", name: e.place, address: { "@type": "PostalAddress", addressLocality: e.place, addressCountry: "VN" } },
    organizer: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
  };
};

type PostImage = { slug: string; cover: { fileName: string } | null };

/** Có ảnh bìa thì dùng bản 1200×630 đã cắt sẵn, không thì vẽ ảnh từ tiêu đề. */
export const postImage = (p: PostImage) => (p.cover ? mediaUrl(shareName(p.cover.fileName)) : `/og/truyen-thong/${p.slug}`);

export const articleLd = (p: PostImage & { title: string; excerpt: string; publishedAt: Date; modifiedAt: Date }) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline: p.title,
  description: p.excerpt,
  image: absoluteUrl(postImage(p)),
  datePublished: isoVn(p.publishedAt),
  dateModified: isoVn(p.modifiedAt),
  mainEntityOfPage: absoluteUrl(`/truyen-thong/${p.slug}`),
  inLanguage: "vi",
  author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
  publisher: { "@id": organizationId() },
});
