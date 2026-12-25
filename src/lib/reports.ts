import type { EventType } from "@/generated/prisma/enums";
import { monthOf } from "./dates";

type Dated = { day: string };

export type ReportInput = {
  members: { month: number; members: number | null }[];
  trades: (Dated & { value: number })[];
  needs: Dated[];
  joins: Dated[];
  posts: (Dated & { hasVideo: boolean })[];
  events: (Dated & { type: EventType; attendeeCount: number | null; guestCount: number | null })[];
};

export type MonthReport = {
  month: number;
  amount: number;
  deals: number;
  needs: number;
  members: number | null;
  posts: number;
  videos: number;
  joined: number;
  events: number;
  attendance: number;
  guests: number;
  learning: number;
};

export const LEARNING_TYPES: EventType[] = ["TRAINING", "WORKSHOP"];

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Các mục truyền vào phải thuộc cùng một năm và đã được duyệt hoặc công bố. */
export function buildReports(input: ReportInput): MonthReport[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const inMonth = <T extends Dated>(xs: T[]) => xs.filter((x) => monthOf(x.day) === month);
    const trades = inMonth(input.trades);
    const posts = inMonth(input.posts);
    const held = inMonth(input.events).filter((e) => e.attendeeCount !== null);
    return {
      month,
      amount: sum(trades.map((t) => t.value)),
      deals: trades.length,
      needs: inMonth(input.needs).length,
      members: input.members.find((m) => m.month === month)?.members ?? null,
      posts: posts.length,
      videos: posts.filter((p) => p.hasVideo).length,
      joined: inMonth(input.joins).length,
      events: held.length,
      attendance: sum(held.map((e) => e.attendeeCount ?? 0)),
      guests: sum(held.map((e) => e.guestCount ?? 0)),
      learning: held.filter((e) => LEARNING_TYPES.includes(e.type)).length,
    };
  });
}
