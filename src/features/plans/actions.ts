"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/features/auth/session";
import { getDb } from "@/lib/db";
import { CHECK_FIELDS, checkbox, done, failed, fieldErrors, integer, optionalInteger, text, type ActionState } from "@/lib/form";

const yearSchema = z.object({
  year: integer(2020, 2100, "Năm chưa đúng"),
  isDraft: checkbox,
  targetSummary: text(300, "Vui lòng nhập mục tiêu năm"),
  tradeTarget: integer(1, 100_000_000, "Vui lòng nhập số triệu đồng"),
});

export async function saveYearAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = yearSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(CHECK_FIELDS, fieldErrors(parsed.error));
  const { year, ...data } = parsed.data;
  const { count } = await getDb().clubYear.updateMany({ where: { year }, data });
  if (count === 0 && !(await getDb().clubYear.findUnique({ where: { year } }))) return failed(`Chưa có dữ liệu năm ${year}.`);
  revalidatePath("/", "layout");
  return done("Đã lưu mục tiêu năm.");
}

const planSchema = z.object({
  topic: text(120, "Thiếu chủ đề"),
  text: text(300, "Thiếu nội dung"),
  members: optionalInteger(0, 100_000, "Số hội viên chưa đúng"),
});

export async function savePlansAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const year = integer(2020, 2100, "Năm chưa đúng").safeParse(form.get("year"));
  if (!year.success) return failed("Năm chưa đúng.");
  const db = getDb();
  const months = (await db.monthPlan.findMany({ where: { year: year.data }, select: { month: true } })).map((p) => p.month);
  const errors: Record<string, string> = {};
  const updates = [];
  for (const month of months) {
    const parsed = planSchema.safeParse({ topic: form.get(`topic-${month}`), text: form.get(`text-${month}`), members: form.get(`members-${month}`) });
    if (parsed.success) updates.push(db.monthPlan.update({ where: { year_month: { year: year.data, month } }, data: parsed.data }));
    else for (const [key, message] of Object.entries(fieldErrors(parsed.error))) errors[`${key}-${month}`] = message;
  }
  if (Object.keys(errors).length > 0) return failed(CHECK_FIELDS, errors);
  await db.$transaction(updates);
  revalidatePath("/", "layout");
  return done("Đã lưu kế hoạch 12 tháng.");
}
