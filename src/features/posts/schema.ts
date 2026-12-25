import { z } from "zod";
import { fieldErrors, type FieldErrors } from "@/lib/form";
import { youtubeId } from "@/lib/youtube";
import { cleanContent, excerptOf, isBlank } from "./content";

export const POST_LIMITS = { title: 200, slug: 150, excerpt: 300, content: 400_000, youtubeUrl: 300, seoTitle: 200, seoDescription: 300 } as const;

const line = (max: number) => z.string().transform((v) => v.replace(/\s+/g, " ").trim()).pipe(z.string().max(max, `Tối đa ${max} ký tự`));

/** Bản nháp được phép thiếu. */
export const postFieldsSchema = z.object({
  title: line(POST_LIMITS.title),
  slug: line(POST_LIMITS.slug),
  excerpt: line(POST_LIMITS.excerpt),
  content: z.string().max(POST_LIMITS.content, "Bài viết quá dài").transform(cleanContent),
  youtubeUrl: line(POST_LIMITS.youtubeUrl),
  coverId: z.number().int().positive().nullable(),
  seoTitle: line(POST_LIMITS.seoTitle),
  seoDescription: line(POST_LIMITS.seoDescription),
});
export type PostFields = z.infer<typeof postFieldsSchema>;

export const EMPTY_POST: PostFields = { title: "", slug: "", excerpt: "", content: "", youtubeUrl: "", coverId: null, seoTitle: "", seoDescription: "" };

export function parsePost(raw: unknown): { ok: true; data: PostFields } | { ok: false; errors: FieldErrors } {
  const r = postFieldsSchema.safeParse(raw);
  return r.success ? { ok: true, data: r.data } : { ok: false, errors: fieldErrors(r.error) };
}

/** Điều kiện để bài được lên web. */
export function publishErrors(f: PostFields): FieldErrors | null {
  const errors: FieldErrors = {};
  if (!f.title) errors.title = "Vui lòng nhập tiêu đề";
  if (isBlank(f.content) && !f.youtubeUrl) errors.content = "Bài viết chưa có nội dung";
  else if (!f.excerpt && !excerptOf(f.content)) errors.excerpt = "Vui lòng nhập tóm tắt";
  if (f.youtubeUrl && !youtubeId(f.youtubeUrl)) errors.youtubeUrl = "Link YouTube chưa đúng";
  return Object.keys(errors).length > 0 ? errors : null;
}
