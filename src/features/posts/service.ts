import { randomBytes } from "node:crypto";
import type { Post, PrismaClient } from "@/generated/prisma/client";
import { isUniqueViolation, type FieldErrors } from "@/lib/form";
import { slugify } from "@/lib/slug";
import { contentHasVideo, excerptOf } from "./content";
import { postFieldsSchema, publishErrors, type PostFields } from "./schema";

export type SaveInput = {
  id: number | null;
  version: number;
  /** publish: đăng hoặc cập nhật bài đã đăng. unpublish: chuyển về nháp. discard: bỏ bản sửa chưa đăng. */
  intent: "draft" | "publish" | "unpublish" | "discard";
  fields: PostFields;
  /** Chỉ dùng với publish. null là đăng ngay, hoặc giữ ngày đăng cũ nếu bài đang trên web. */
  publishAt: Date | null;
};
export type SaveResult = { ok: true; post: Post } | { ok: false; error: string; errors?: FieldErrors };

export const isLive = (post: { publishedAt: Date | null }, now: Date) => post.publishedAt !== null && post.publishedAt <= now;

/** Nội dung đang soạn: bản sửa chưa đăng nếu có, không thì nội dung chính. */
export function workingFields(post: Post): PostFields {
  const draft = post.draft && postFieldsSchema.safeParse(post.draft);
  if (draft && draft.success) return draft.data;
  return {
    title: post.title, slug: post.slug, excerpt: post.excerpt, content: post.content, youtubeUrl: post.youtubeUrl ?? "",
    coverId: post.coverId, seoTitle: post.seoTitle ?? "", seoDescription: post.seoDescription ?? "",
  };
}

async function freeSlug(db: PrismaClient, wanted: string, ownId: number | null) {
  const base = slugify(wanted) || `bai-viet-${randomBytes(3).toString("hex")}`;
  const rows = await db.post.findMany({ where: { slug: { startsWith: base }, ...(ownId && { id: { not: ownId } }) }, select: { slug: true } });
  const taken = new Set(rows.map((r) => r.slug));
  for (let i = 1; ; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!taken.has(slug)) return slug;
  }
}

const columns = (f: PostFields) => ({
  title: f.title,
  excerpt: f.excerpt,
  content: f.content,
  youtubeUrl: f.youtubeUrl || null,
  hasVideo: Boolean(f.youtubeUrl) || contentHasVideo(f.content),
  coverId: f.coverId,
  seoTitle: f.seoTitle || null,
  seoDescription: f.seoDescription || null,
});

const CONFLICT = "Bài này vừa được lưu ở một cửa sổ khác. Chép lại phần anh chị vừa viết rồi tải lại trang.";

export async function savePost(db: PrismaClient, input: SaveInput, now: Date): Promise<SaveResult> {
  const { id, version, intent, publishAt } = input;
  const current = id === null ? null : await db.post.findUnique({ where: { id } });
  if (id !== null && !current) return { ok: false, error: "Bài viết này đã bị xoá." };
  if (current && current.version !== version) return { ok: false, error: CONFLICT };

  let fields = input.fields;
  if (fields.coverId && !(await db.media.findFirst({ where: { id: fields.coverId, kind: "IMAGE" }, select: { id: true } }))) fields = { ...fields, coverId: null };

  const live = current !== null && isLive(current, now);
  let data: Parameters<typeof db.post.updateMany>[0]["data"];

  if (intent === "discard") {
    data = { draft: null as never };
  } else if (intent === "publish") {
    const errors = publishErrors(fields);
    if (errors) return { ok: false, error: "Chưa đăng được. Vui lòng kiểm tra các ô được đánh dấu.", errors };
    data = {
      ...columns({ ...fields, excerpt: fields.excerpt || excerptOf(fields.content) }),
      publishedAt: publishAt ?? (live ? current.publishedAt : now),
      editedAt: now,
    };
  } else if (intent === "unpublish") {
    data = { ...columns(fields), publishedAt: null };
  } else if (current?.publishedAt) {
    // Bài đang trên web hoặc đã hẹn giờ: cất bản sửa riêng, web giữ nguyên tới khi bấm Cập nhật.
    data = { draft: fields };
  } else {
    data = columns(fields);
  }

  if (intent === "publish" || intent === "unpublish") data.draft = null as never;
  // Bài đang trên web thì giữ nguyên địa chỉ, để link đã chia sẻ không hỏng.
  const keepsSlug = live || (intent === "draft" && current?.publishedAt) || intent === "discard";
  if (!keepsSlug) data.slug = await freeSlug(db, fields.slug || fields.title, id);

  try {
    if (!current) {
      const created = await db.post.create({ data: { ...columns(fields), ...data, version: 1 } as Parameters<typeof db.post.create>[0]["data"] });
      return { ok: true, post: created };
    }
    const { count } = await db.post.updateMany({ where: { id: current.id, version }, data: { ...data, version: { increment: 1 } } });
    if (count === 0) return { ok: false, error: CONFLICT };
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: "Địa chỉ bài viết vừa bị trùng. Vui lòng lưu lại." };
    throw e;
  }
  return { ok: true, post: await db.post.findUniqueOrThrow({ where: { id: current.id } }) };
}

/** Các bài đang dùng một tệp, kể cả trong bản sửa chưa đăng. */
export async function postsUsing(db: PrismaClient, media: { id: number; fileName: string }) {
  return db.post.findMany({
    where: { OR: [{ coverId: media.id }, { content: { contains: media.fileName } }, { draft: { string_contains: media.fileName, path: "$.content" } }, { draft: { path: "$.coverId", equals: media.id } }] },
    select: { id: true, title: true },
    take: 5,
  });
}
