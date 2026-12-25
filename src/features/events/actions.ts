"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/features/auth/session";
import { REMINDER_OPTIONS, scheduleForEvent } from "@/features/notifications/service";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { CHECK_FIELDS, done, failed, fieldErrors, optionalInteger, vnDateTime, type ActionState } from "@/lib/form";
import { eventSchema } from "./schema";
import { cancelEvent, createEvent, deleteEvent, recordAttendance, updateEvent } from "./service";

const NOT_FOUND = "Không tìm thấy sự kiện này.";
const refreshAll = () => revalidatePath("/", "layout");

const pickedReminders = (form: FormData) =>
  REMINDER_OPTIONS.map((o) => o.minutes).filter((m) => form.getAll("reminder").includes(String(m)));

const skippedText = (n: number) => (n > 0 ? ` ${n} lời nhắc bị bỏ qua vì đã quá giờ gửi.` : "");

/** null là không báo. Trả về lỗi khi giờ hẹn không hợp lệ. */
function announceTime(form: FormData, now: Date): { at: Date | null } | { error: string } {
  const mode = form.get("announce");
  if (mode === "now") return { at: now };
  if (mode !== "later") return { at: null };
  const parsed = vnDateTime.safeParse(form.get("announceAt"));
  if (!parsed.success) return { error: "Vui lòng chọn ngày giờ gửi" };
  return parsed.data > now ? { at: parsed.data } : { error: "Giờ gửi phải ở tương lai" };
}

export async function createEventAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const now = new Date();
  const parsed = eventSchema.safeParse(Object.fromEntries(form));
  const announce = announceTime(form, now);
  const errors = {
    ...(!parsed.success && fieldErrors(parsed.error)),
    ...("error" in announce && { announceAt: announce.error }),
  };
  if (!parsed.success || "error" in announce) return failed(CHECK_FIELDS, errors);
  if (announce.at && announce.at >= parsed.data.startsAt)
    return failed(CHECK_FIELDS, { announceAt: "Phải báo trước khi sự kiện bắt đầu" });
  const { event } = await createEvent(getDb(), parsed.data, { announceAt: announce.at, reminders: pickedReminders(form) }, now);
  refreshAll();
  redirect(`/admin/su-kien/${event.id}?moi=1`);
}

export async function updateEventAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  const parsed = eventSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!id || !(await getDb().event.findUnique({ where: { id }, select: { id: true } }))) return failed(NOT_FOUND);
  const { notified } = await updateEvent(getDb(), id, parsed.data, { notify: form.get("notify") === "on", now: new Date() });
  refreshAll();
  return done(notified ? "Đã lưu. Người đã đăng ký sẽ nhận email báo thay đổi." : "Đã lưu.");
}

export async function addRemindersAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  const event = id ? await getDb().event.findUnique({ where: { id } }) : null;
  const now = new Date();
  if (!event) return failed(NOT_FOUND);
  if (event.cancelledAt || event.startsAt <= now) return failed("Sự kiện đã huỷ hoặc đã bắt đầu.");
  const announce = announceTime(form, now);
  if ("error" in announce) return failed(CHECK_FIELDS, { announceAt: announce.error });
  if (announce.at && announce.at >= event.startsAt) return failed(CHECK_FIELDS, { announceAt: "Phải báo trước khi sự kiện bắt đầu" });
  const reminders = pickedReminders(form);
  if (!announce.at && reminders.length === 0) return failed("Vui lòng chọn ít nhất một thông báo.");
  const { skippedReminders } = await scheduleForEvent(getDb(), event, { announceAt: announce.at, reminders }, now);
  refreshAll();
  return done(`Đã đặt lịch thông báo.${skippedText(skippedReminders)}`);
}

export async function cancelEventAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  const notify = form.get("notify") === "on";
  if (!id || !(await cancelEvent(getDb(), id, { notify, now: new Date() }))) return failed("Sự kiện này đã được huỷ trước đó.");
  refreshAll();
  return done(notify ? "Đã huỷ. Người đã đăng ký sẽ nhận email báo." : "Đã huỷ sự kiện.");
}

export async function deleteEventAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  if (!id || !(await deleteEvent(getDb(), id))) return failed("Sự kiện đã có người đăng ký nên không xoá được. Vui lòng dùng nút huỷ.");
  refreshAll();
  redirect("/admin/su-kien");
}

const attendanceSchema = z.object({
  attendeeCount: optionalInteger(0, 100_000, "Vui lòng nhập số từ 0 trở lên"),
  guestCount: optionalInteger(0, 100_000, "Vui lòng nhập số từ 0 trở lên"),
}).refine((v) => v.guestCount === null || (v.attendeeCount !== null && v.guestCount <= v.attendeeCount), {
  path: ["guestCount"],
  message: "Số khách mời không được lớn hơn tổng số người dự",
});

export async function attendanceAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  const parsed = attendanceSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(CHECK_FIELDS, fieldErrors(parsed.error));
  if (!id || !(await recordAttendance(getDb(), id, parsed.data, new Date()))) return failed("Chỉ điểm danh được khi sự kiện đã bắt đầu.");
  refreshAll();
  return done("Đã lưu điểm danh. Báo cáo đã cập nhật.");
}
