"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/features/auth/session";
import { mailConfig } from "@/features/mail/config";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { CHECK_FIELDS, done, failed, fieldErrors, type ActionState } from "@/lib/form";
import { siteUrl } from "@/lib/site";
import { notificationSchema } from "./schema";
import { cancelNotification, composeNotification, retryFailed } from "./service";

const refreshAdmin = () => revalidatePath("/admin", "layout");

export async function createNotificationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const now = new Date();
  const db = getDb();
  const parsed = notificationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(CHECK_FIELDS, fieldErrors(parsed.error));
  const { subject, message, audience, eventId, when, sendAt } = parsed.data;
  const event = eventId ? await db.event.findUnique({ where: { id: eventId } }) : null;
  if (eventId && !event) return failed(CHECK_FIELDS, { eventId: "Không tìm thấy sự kiện này" });

  if (form.get("intent") === "test") {
    const mail = composeNotification({ subject, message, audience }, event, null, siteUrl());
    await db.email.create({ data: { ...mail, subject: `[Thử] ${mail.subject}`, toAddress: admin.email } });
    return done(`Đã xếp hàng email thử tới ${admin.email}.${mailConfig() ? "" : " Email sẽ gửi khi máy chủ mail được cấu hình."}`);
  }

  if (when === "later" && (!sendAt || sendAt <= now)) return failed(CHECK_FIELDS, { sendAt: "Giờ gửi phải ở tương lai" });
  const created = await db.notification.create({
    data: { kind: "CUSTOM", subject, message, audience, eventId, sendAt: when === "later" ? sendAt! : now },
  });
  refreshAdmin();
  redirect(`/admin/thong-bao/${created.id}`);
}

export async function cancelNotificationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  if (!id || !(await cancelNotification(getDb(), id))) return failed("Thông báo này đã gửi hoặc đã huỷ.");
  refreshAdmin();
  return done("Đã huỷ thông báo.");
}

export async function retryFailedAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  const count = id ? await retryFailed(getDb(), id, new Date()) : 0;
  if (count === 0) return failed("Không có email nào gửi lại được.");
  refreshAdmin();
  return done(`Đã xếp hàng gửi lại ${count} email.`);
}
