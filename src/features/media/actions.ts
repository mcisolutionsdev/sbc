"use server";

import type { Media, MediaKind } from "@/generated/prisma/client";
import { currentAdmin } from "@/features/auth/session";
import { postsUsing } from "@/features/posts/service";
import { getDb } from "@/lib/db";
import { removeStored } from "./storage";

const PAGE_SIZE = 24;
const SESSION_ENDED = "Phiên đăng nhập đã hết. Mở tab mới, đăng nhập lại rồi thử lại.";

export async function listMedia(kind: MediaKind, page: number): Promise<{ items: Media[]; hasMore: boolean; error?: string }> {
  if (!(await currentAdmin())) return { items: [], hasMore: false, error: SESSION_ENDED };
  const safePage = Number.isInteger(page) && page > 0 && page < 10_000 ? page : 1;
  const rows = await getDb().media.findMany({
    where: { kind: kind === "VIDEO" ? "VIDEO" : "IMAGE" },
    orderBy: { id: "desc" },
    skip: (safePage - 1) * PAGE_SIZE,
    take: PAGE_SIZE + 1,
  });
  return { items: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function deleteMedia(id: number): Promise<{ ok: boolean; error?: string }> {
  if (!(await currentAdmin())) return { ok: false, error: SESSION_ENDED };
  const db = getDb();
  const media = Number.isInteger(id) ? await db.media.findUnique({ where: { id } }) : null;
  if (!media) return { ok: true };
  const used = await postsUsing(db, media);
  if (used.length > 0) return { ok: false, error: `Tệp đang dùng trong bài “${used[0]!.title || "chưa có tiêu đề"}”${used.length > 1 ? " và bài khác" : ""}. Gỡ khỏi bài trước rồi mới xoá.` };
  await db.media.delete({ where: { id } });
  await removeStored(media.fileName);
  return { ok: true };
}
