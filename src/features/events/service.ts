import type { PrismaClient } from "@/generated/prisma/client";
import { EVENT_CANCELLED, scheduleForEvent, syncEventNotifications } from "@/features/notifications/service";
import { formatDate, vnDate, vnTime } from "@/lib/dates";
import { slugify } from "@/lib/slug";
import type { EventInput } from "./schema";

type Schedule = { announceAt: Date | null; reminders: number[] };

async function freeSlug(db: PrismaClient, base: string) {
  const taken = new Set((await db.event.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((e) => e.slug));
  for (let i = 1; ; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!taken.has(slug)) return slug;
  }
}

export async function createEvent(db: PrismaClient, input: EventInput, schedule: Schedule, now: Date) {
  const { day, ...data } = input;
  const slug = await freeSlug(db, `${slugify(input.title) || "su-kien"}-${day}`);
  return db.$transaction(async (tx) => {
    const event = await tx.event.create({ data: { ...data, slug } });
    return { event, ...(await scheduleForEvent(tx, event, schedule, now)) };
  });
}

/** Địa chỉ trang giữ nguyên khi sửa, để link đã chia sẻ không hỏng. */
export async function updateEvent(db: PrismaClient, id: number, input: EventInput, { notify, now }: { notify: boolean; now: Date }) {
  const { day: _day, ...data } = input;
  void _day;
  return db.$transaction(async (tx) => {
    const before = await tx.event.findUniqueOrThrow({ where: { id } });
    const event = await tx.event.update({ where: { id }, data });
    await syncEventNotifications(tx, event);
    const moved = before.startsAt.getTime() !== event.startsAt.getTime() || before.endsAt.getTime() !== event.endsAt.getTime() || before.place !== event.place;
    if (notify && moved)
      await tx.notification.create({
        data: {
          kind: "CUSTOM", audience: "REGISTRANTS", eventId: id, sendAt: now,
          subject: `Thay đổi lịch: ${event.title}`.slice(0, 200),
          message: `Chương trình anh chị đã đăng ký có thay đổi về thời gian hoặc địa điểm.\n\nLịch cũ: ${vnTime(before.startsAt)}, ${formatDate(vnDate(before.startsAt))}, ${before.place}.\n\nAnh chị vui lòng xem thông tin mới bên dưới.`,
        },
      });
    return { event, notified: notify && moved };
  });
}

export async function cancelEvent(db: PrismaClient, id: number, { notify, now }: { notify: boolean; now: Date }) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.event.updateMany({ where: { id, cancelledAt: null }, data: { cancelledAt: now } });
    if (count === 0) return false;
    const event = await tx.event.findUniqueOrThrow({ where: { id } });
    await tx.notification.updateMany({ where: { eventId: id, status: "SCHEDULED" }, data: { status: "CANCELLED" } });
    // Email báo sự kiện hoặc nhắc lịch đang xếp hàng cũng không được gửi nữa.
    await tx.email.updateMany({ where: { status: "PENDING", notification: { eventId: id } }, data: { status: "FAILED", lastError: EVENT_CANCELLED } });
    if (notify)
      await tx.notification.create({
        data: {
          kind: "CUSTOM", audience: "REGISTRANTS", eventId: id, sendAt: now,
          subject: `Huỷ sự kiện: ${event.title}`.slice(0, 200),
          message: "Rất tiếc, chương trình anh chị đã đăng ký dưới đây không diễn ra như dự kiến.\n\nBan Điều hành xin lỗi vì sự thay đổi này và mong gặp anh chị ở chương trình tiếp theo.",
        },
      });
    return true;
  });
}

/** Chỉ xoá hẳn được sự kiện chưa có ai đăng ký. Có người rồi thì phải huỷ, để còn báo cho họ. */
export async function deleteEvent(db: PrismaClient, id: number) {
  const { count } = await db.event.deleteMany({ where: { id, submissions: { none: {} } } });
  return count === 1;
}

export async function recordAttendance(db: PrismaClient, id: number, counts: { attendeeCount: number | null; guestCount: number | null }, now: Date) {
  const { count } = await db.event.updateMany({ where: { id, startsAt: { lte: now }, cancelledAt: null }, data: counts });
  return count === 1;
}
