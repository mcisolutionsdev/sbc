import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import type { EventType } from "@/generated/prisma/enums";
import { vnDate, yearOf, yearRange } from "./dates";
import { getDb } from "./db";
import { resolveYear } from "./params";
import { buildReports } from "./reports";

/** Mọi trang đọc dữ liệu theo từng yêu cầu, nên lịch và số liệu luôn mới. */
async function ready() {
  await connection();
  return getDb();
}

const eventFields = {
  id: true, slug: true, title: true, type: true, startsAt: true, endsAt: true,
  place: true, isOnline: true, attendeeCount: true, cancelledAt: true, updatedAt: true,
} as const;

type EventRow = {
  id: number; slug: string; title: string; type: EventType; startsAt: Date; endsAt: Date;
  place: string; isOnline: boolean; attendeeCount: number | null; cancelledAt: Date | null; updatedAt: Date;
};

const toEventView = <T extends EventRow>(e: T, now: Date) => ({
  ...e,
  day: vnDate(e.startsAt),
  isOpen: e.attendeeCount === null && e.cancelledAt === null && e.startsAt > now,
});
export type EventView = ReturnType<typeof toEventView<EventRow>>;

export const getClub = cache(async () => {
  const db = await ready();
  const current = yearOf(vnDate(new Date()));
  const years = await db.clubYear.findMany({ select: { year: true } });
  const year = resolveYear(years.map((y) => y.year), current);
  const club = await db.clubYear.findUnique({
    where: { year },
    include: { leaders: { orderBy: { position: "asc" } }, plans: { orderBy: { month: "asc" } }, targets: { orderBy: { position: "asc" } } },
  });
  return {
    year,
    /** Tháng mở sẵn: tháng này nếu đang ở trong năm, không thì tháng gần nhất của năm đó. */
    defaultMonth: year > current ? 1 : year < current ? 12 : Number(vnDate(new Date()).slice(5, 7)),
    isDraft: club?.isDraft ?? false,
    targetSummary: club?.targetSummary ?? null,
    tradeTarget: club?.tradeTarget ?? 0,
    leaders: club?.leaders ?? [],
    plans: club?.plans ?? [],
    targets: club?.targets ?? [],
  };
});

export async function getUpcomingEvents(limit: number, types?: EventType[]) {
  const db = await ready();
  const now = new Date();
  const rows = await db.event.findMany({
    where: { startsAt: { gt: now }, attendeeCount: null, cancelledAt: null, ...(types && { type: { in: types } }) },
    orderBy: { startsAt: "asc" },
    take: limit,
    select: eventFields,
  });
  return rows.map((e) => toEventView(e, now));
}

export async function getEventsOfYear(year: number, types?: EventType[]) {
  const db = await ready();
  const now = new Date();
  const rows = await db.event.findMany({
    where: { startsAt: yearRange(year), ...(types && { type: { in: types } }) },
    orderBy: { startsAt: "asc" },
    select: eventFields,
  });
  return rows.map((e) => toEventView(e, now));
}

/** Cho ứng dụng lịch: từ 3 tháng trước trở đi, gồm cả sự kiện đã huỷ để lịch đã lưu được cập nhật. */
export async function getCalendarFeed() {
  const db = await ready();
  return db.event.findMany({
    where: { startsAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } },
    orderBy: { startsAt: "asc" },
    take: 500,
    select: eventFields,
  });
}

export const getEvent = cache(async (slug: string) => {
  const db = await ready();
  const event = await db.event.findUnique({ where: { slug }, select: { ...eventFields, description: true } });
  return event && toEventView(event, new Date());
});

const published = () => ({ publishedAt: { not: null, lte: new Date() } });
const coverFields = { select: { fileName: true, width: true, height: true } } as const;
const postFields = { id: true, slug: true, title: true, excerpt: true, hasVideo: true, publishedAt: true, cover: coverFields } as const;
/** Bài hẹn giờ được sửa trước lúc đăng, nên ngày sửa không được sớm hơn ngày đăng. */
const modifiedAt = (p: { publishedAt: Date | null; editedAt: Date }) => (p.publishedAt && p.publishedAt > p.editedAt ? p.publishedAt : p.editedAt);

export async function getPosts({ page = 1, perPage, videoOnly = false }: { page?: number; perPage: number; videoOnly?: boolean }) {
  const db = await ready();
  const where = { ...published(), ...(videoOnly && { hasVideo: true }) };
  const [rows, total] = await Promise.all([
    db.post.findMany({ where, orderBy: [{ publishedAt: "desc" }, { id: "desc" }], skip: (page - 1) * perPage, take: perPage, select: postFields }),
    db.post.count({ where }),
  ]);
  return { posts: rows.map((p) => ({ ...p, day: vnDate(p.publishedAt!) })), pages: Math.max(1, Math.ceil(total / perPage)) };
}
export type PostView = Awaited<ReturnType<typeof getPosts>>["posts"][number];

export const getPost = cache(async (slug: string) => {
  const db = await ready();
  const post = await db.post.findFirst({ where: { slug, ...published() }, omit: { draft: true }, include: { cover: coverFields } });
  return post && { ...post, publishedAt: post.publishedAt!, modifiedAt: modifiedAt(post), day: vnDate(post.publishedAt!) };
});

/** Chỉ lấy ngày và giá trị. Không đọc tên, liên hệ hay ghi chú của người gửi. */
export async function getReports(year: number, plans: { month: number; members: number | null }[]) {
  const db = await ready();
  const range = yearRange(year);
  const [trades, others, posts, events] = await Promise.all([
    db.submission.findMany({
      where: { kind: "TRADE", status: "APPROVED", dealDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } },
      select: { dealDate: true, dealValue: true },
    }),
    db.submission.findMany({
      where: { kind: { in: ["NEED", "JOIN"] }, status: "APPROVED", createdAt: range },
      select: { kind: true, createdAt: true },
    }),
    db.post.findMany({ where: { publishedAt: { ...range, lte: new Date() } }, select: { publishedAt: true, hasVideo: true } }),
    db.event.findMany({ where: { startsAt: range, cancelledAt: null }, select: { startsAt: true, type: true, attendeeCount: true, guestCount: true } }),
  ]);
  const dated = (kind: "NEED" | "JOIN") => others.filter((o) => o.kind === kind).map((o) => ({ day: vnDate(o.createdAt) }));
  return buildReports({
    members: plans,
    trades: trades.map((t) => ({ day: t.dealDate!.toISOString().slice(0, 10), value: t.dealValue ?? 0 })),
    needs: dated("NEED"),
    joins: dated("JOIN"),
    posts: posts.map((p) => ({ day: vnDate(p.publishedAt!), hasVideo: p.hasVideo })),
    events: events.map((e) => ({ ...e, day: vnDate(e.startsAt) })),
  });
}

export async function getSitemapEntries() {
  const db = await ready();
  const [events, posts] = await Promise.all([
    db.event.findMany({ select: { slug: true, updatedAt: true }, orderBy: { startsAt: "desc" }, take: 20_000 }),
    db.post.findMany({ where: published(), select: { slug: true, publishedAt: true, editedAt: true }, orderBy: { publishedAt: "desc" }, take: 20_000 }),
  ]);
  return { events, posts: posts.map((p) => ({ slug: p.slug, updatedAt: modifiedAt(p) })) };
}
