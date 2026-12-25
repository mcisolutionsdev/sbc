"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/features/auth/session";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { CHECK_FIELDS, done, failed, fieldErrors, isUniqueViolation, type ActionState } from "@/lib/form";
import { memberSchema, parseMemberList } from "./schema";
import { importMembers, saveMember } from "./service";

const MAX_IMPORT = 2000;
const refreshAdmin = () => revalidatePath("/admin", "layout");

export async function saveMemberAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = form.has("id") ? parseId(form.get("id")) : null;
  if (form.has("id") && !id) return failed("Không tìm thấy hội viên này.");
  const parsed = memberSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(CHECK_FIELDS, fieldErrors(parsed.error));
  try {
    await saveMember(getDb(), id, parsed.data);
  } catch (e) {
    if (isUniqueViolation(e)) return failed(CHECK_FIELDS, { email: "Email này đã có trong danh sách" });
    throw e;
  }
  refreshAdmin();
  return done(id ? "Đã lưu." : `Đã thêm ${parsed.data.name}.`);
}

export async function importMembersAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { rows, errors } = parseMemberList(String(form.get("list") ?? ""));
  // Có dòng sai thì chưa thêm ai, để sửa xong dán lại mà không bị trùng người không có email.
  if (errors.length > 0) return failed(`Chưa thêm ai. ${errors.slice(0, 5).join(". ")}${errors.length > 5 ? `. Và ${errors.length - 5} dòng khác.` : "."}`);
  if (rows.length === 0) return failed("Vui lòng dán danh sách, mỗi người một dòng.");
  if (rows.length > MAX_IMPORT) return failed(`Mỗi lần dán tối đa ${MAX_IMPORT} người.`);
  const { added, skipped } = await importMembers(getDb(), rows);
  refreshAdmin();
  return done(`Đã thêm ${added} hội viên.${skipped > 0 ? ` Bỏ qua ${skipped} người đã có email trong danh sách.` : ""}`);
}

export async function deleteMemberAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  if (!id) return failed("Không tìm thấy hội viên này.");
  await getDb().member.deleteMany({ where: { id } });
  refreshAdmin();
  redirect("/admin/hoi-vien");
}
