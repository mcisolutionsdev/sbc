import Link from "next/link";
import type { ReactNode } from "react";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";
import { imageSrcSet, mediaUrl } from "@/lib/media";
import { formatDate, monthOf, vnTime, weekday } from "@/lib/dates";
import type { EventView, PostView } from "@/lib/queries";
import { breadcrumbLd } from "@/lib/seo";
import { PAGES, type PageKey } from "@/lib/site";
import { Cover, Skyline } from "./Art";
import { Icon } from "./Icon";
import { JsonLd } from "./JsonLd";

export const formatNumber = (n: number) => n.toLocaleString("vi-VN");
export const timeRange = (e: Pick<EventView, "startsAt" | "endsAt">) => `${vnTime(e.startsAt)} – ${vnTime(e.endsAt)}`;

export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="arrow-link">
      {children} <span aria-hidden="true">→</span>
    </Link>
  );
}

export const Empty = ({ children = "Chưa có thông tin được công bố." }: { children?: ReactNode }) => <p className="hint">{children}</p>;

export const Tag = ({ tone, children }: { tone?: "green" | "blue" | "amber" | "rose"; children: ReactNode }) => (
  <span className={tone ? `tag tag-${tone}` : "tag"}>{children}</span>
);

export function Hero({ title, lead, actions, short = false }: { title: ReactNode; lead: string; actions: ReactNode; short?: boolean }) {
  return (
    <section className={short ? "hero hero-short" : "hero"}>
      <Skyline className="hero-art" />
      <p className="cap">
        Câu lạc bộ doanh nhân <span aria-hidden="true">/</span> SBC Đại Việt
      </p>
      <h1>{title}</h1>
      <p className="hero-lead">{lead}</p>
      <div className="row">{actions}</div>
    </section>
  );
}

export function PageIntro({ title, lead, action }: { title: string; lead: string; action?: ReactNode }) {
  return (
    <div className="between intro">
      <div>
        <h1>{title}</h1>
        <p>{lead}</p>
      </div>
      {action}
    </div>
  );
}

export function SectionHeading({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="between section-heading">
      <h2>{title}</h2>
      {href && <ArrowLink href={href}>{linkLabel}</ArrowLink>}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      <div className="between">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Tabs({ label, items }: { label: string; items: { href: string; text: string; active: boolean }[] }) {
  return (
    <nav className="tabs" aria-label={label}>
      {items.map((t) => (
        <Link key={t.href} href={t.href} scroll={false} aria-current={t.active ? "page" : undefined}>
          {t.text}
        </Link>
      ))}
    </nav>
  );
}

export function MonthPicker({ month, year, href }: { month: number; year: number; href: (month: number) => string }) {
  return (
    <nav className="months" aria-label={`Chọn tháng năm ${year}`}>
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <Link key={m} href={href(m)} scroll={false} aria-current={m === month ? "page" : undefined} aria-label={`Tháng ${m} năm ${year}`}>
          T{m}
        </Link>
      ))}
    </nav>
  );
}

export function Breadcrumbs({ parent, current, path }: { parent: PageKey; current: string; path: string }) {
  const page = PAGES[parent];
  return (
    <>
      <nav className="breadcrumbs" aria-label="Đường dẫn">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link href={page.path}>{page.nav}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{current}</span>
      </nav>
      <JsonLd data={breadcrumbLd([{ name: "Trang chủ", path: "/" }, { name: page.nav, path: page.path }, { name: current, path }])} />
    </>
  );
}

function EventAction({ event }: { event: EventView }) {
  return event.isOpen ? (
    <Link href={`/su-kien/${event.slug}#dang-ky`} className="btn btn-green" aria-label={`Đăng ký: ${event.title}`}>
      Đăng ký
    </Link>
  ) : (
    <Tag tone={event.cancelledAt ? "amber" : "blue"}>{event.cancelledAt ? "Đã huỷ" : "Đã diễn ra"}</Tag>
  );
}

export function EventCards({ events, empty }: { events: EventView[]; empty?: string }) {
  if (events.length === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="grid">
      {events.map((e, i) => (
        <article key={e.id} className="card">
          <Cover index={i} label={EVENT_TYPE_LABEL[e.type]} />
          <div className="between">
            <time className="mini" dateTime={e.startsAt.toISOString()}>{formatDate(e.day)}</time>
            <small>{timeRange(e)}</small>
          </div>
          <h3>
            <Link href={`/su-kien/${e.slug}`}>{e.title}</Link>
          </h3>
          <p className="grow">{e.place}</p>
          <EventAction event={e} />
        </article>
      ))}
    </div>
  );
}

export function EventRows({ events }: { events: EventView[] }) {
  if (events.length === 0) return <Empty />;
  return (
    <ul className="rows">
      {events.map((e) => (
        <li key={e.id} className="item">
          <time className="date" dateTime={e.startsAt.toISOString()}>
            <span className="sr-only">{`${weekday(e.day)}, ${formatDate(e.day)}`}</span>
            <span aria-hidden="true">{e.day.slice(8)}</span>
            <small aria-hidden="true">TH {monthOf(e.day)}</small>
          </time>
          <div className="grow">
            <Link href={`/su-kien/${e.slug}`} className="item-title">{e.title}</Link>
            <small>{`${timeRange(e)} · ${e.place}`}</small>
          </div>
          <EventAction event={e} />
        </li>
      ))}
    </ul>
  );
}

export function PostCards({ posts }: { posts: PostView[] }) {
  if (posts.length === 0) return <Empty />;
  return (
    <div className="grid">
      {posts.map((p, i) => (
        <article key={p.id} className="card">
          {p.cover ? (
            <div className="cover cover-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đã có sẵn các cỡ từ lúc tải lên */}
              <img src={mediaUrl(p.cover.fileName)} srcSet={imageSrcSet(p.cover.fileName, p.cover.width)} sizes="(max-width: 690px) 92vw, 390px" alt="" loading="lazy" decoding="async" />
              {p.hasVideo && <span className="cover-label">Video</span>}
            </div>
          ) : (
            <Cover index={i} label={p.hasVideo ? "Video" : "SBC Đại Việt"} />
          )}
          <time className="mini" dateTime={p.day}>{formatDate(p.day)}</time>
          <h3>
            <Link href={`/truyen-thong/${p.slug}`}>{p.title}</Link>
          </h3>
          <p className="grow">{p.excerpt}</p>
          <span className="arrow-link" aria-hidden="true">{p.hasVideo ? "Xem video" : "Đọc bài"} →</span>
        </article>
      ))}
    </div>
  );
}

export function Steps({ title, steps }: { title: string; steps: [title: string, text: string][] }) {
  return (
    <aside className="aside">
      <p className="cap">SBC Đại Việt</p>
      <h2>{title}</h2>
      <ol>
        {steps.map(([name, text]) => (
          <li key={name}>
            <b>{name}</b>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <Skyline />
    </aside>
  );
}

export const IconBadge = ({ name, tone }: { name: Parameters<typeof Icon>[0]["name"]; tone?: "blue" | "amber" | "rose" }) => (
  <span className={tone ? `icon tag-${tone}` : "icon"}>
    <Icon name={name} />
  </span>
);
