"use server";

import { redirect } from "next/navigation";
import { currentAdmin, requireAdmin } from "@/features/auth/session";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { failed, vnDateTime, type ActionState, type FieldErrors } from "@/lib/form";
import { parsePost, type PostFields } from "./schema";
import { savePost, workingFields, type SaveInput } from "./service";

export type SavedPost = { id: number; version: number; slug: string; publishedAt: string | null; hasDraft: boolean; fields: PostFields };
export type SavePostResult = { ok: true; post: SavedPost } | { ok: false; error: string; errors?: FieldErrors };

const INTENTS = ["draft", "publish", "unpublish", "discard"] as const;

/** `publishAt` dạng YYYY-MM-DDTHH:mm theo giờ Việt Nam, chuỗi trống là đăng ngay. */
export async function savePostAction(input: { id: number | null; version: number; intent: SaveInput["intent"]; fields: PostFields; publishAt: string }): Promise<SavePostResult> {
  // Không chuyển sang trang đăng nhập ở đây, vì sẽ mất phần đang viết.
  if (!(await currentAdmin())) return { ok: false, error: "Phiên đăng nhập đã hết. Mở tab mới, đăng nhập lại rồi quay lại đây bấm lưu." };
  const intent = INTENTS.find((i) => i === input?.intent);
  const id = input?.id;
  if (!intent || !Number.isInteger(input.version) || (id !== null && !Number.isInteger(id))) return { ok: false, error: "Yêu cầu không hợp lệ." };
  const parsed = parsePost(input.fields);
  if (!parsed.ok) return { ok: false, error: "Chưa lưu được. Vui lòng kiểm tra các ô được đánh dấu.", errors: parsed.errors };

  const now = new Date();
  let publishAt: Date | null = null;
  if (intent === "publish" && input.publishAt) {
    const time = vnDateTime.safeParse(input.publishAt);
    if (!time.success) return { ok: false, error: "Ngày giờ đăng chưa đúng.", errors: { publishAt: "Ngày giờ đăng chưa đúng" } };
    publishAt = time.data;
  }
  const result = await savePost(getDb(), { id, version: input.version, intent, fields: parsed.data, publishAt }, now);
  if (!result.ok) return result;
  const { post } = result;
  return {
    ok: true,
    post: { id: post.id, version: post.version, slug: post.slug, publishedAt: post.publishedAt?.toISOString() ?? null, hasDraft: post.draft !== null, fields: workingFields(post) },
  };
}

export async function deletePostAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  if (!id) return failed("Không tìm thấy bài viết này.");
  await getDb().post.deleteMany({ where: { id } });
  redirect("/admin/bai-viet");
}
