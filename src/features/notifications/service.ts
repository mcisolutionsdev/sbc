import type { NotificationAudience, Prisma, PrismaClient } from "@/generated/prisma/client";
import { renderEmail, type MailEvent } from "@/features/mail/template";
import { buildIcs, type IcsEvent } from "@/lib/ics";

type Db = PrismaClient | Prisma.TransactionClient;
const MINUTE = 60 * 1000;

export const REMINDER_OPTIONS = [
  { minutes: 7 * 24 * 60, label: "Trước 7 ngày" },
  { minutes: 24 * 60, label: "Trước 1 ngày" },
  { minutes: 2 * 60, label: "Trước 2 giờ" },
] as const;

export const announceSubject = (title: string) => `Sự kiện mới: ${title}`.slice(0, 200);
export const reminderSubject = (title: string) => `Nhắc lịch: ${title}`.slice(0, 200);
const ANNOUNCE_MESSAGE = "SBC Đại Việt trân trọng mời anh chị tham gia chương trình sắp tới của câu lạc bộ.\n\nAnh chị xem thông tin bên dưới và đăng ký để Ban Điều hành chuẩn bị chu đáo.";
const REMINDER_MESSAGE = "Chương trình anh chị đã đăng ký sắp diễn ra. Hẹn gặp anh chị tại sự kiện.";

type EventTime = { id: number; title: string; startsAt: Date };

/** Trả về số lời nhắc bị bỏ qua vì đã quá giờ gửi. */
export async function scheduleForEvent(
  db: Db,
  event: EventTime,
  options: { announceAt: Date | null; reminders: number[] },
  now: Date,
): Promise<{ skippedReminders: number }> {
  if (options.announceAt)
    await db.notification.create({
      data: { kind: "ANNOUNCE", audience: "MEMBERS", eventId: event.id, subject: announceSubject(event.title), message: ANNOUNCE_MESSAGE, sendAt: options.announceAt },
    });
  const wanted = [...new Set(options.reminders)].map((offsetMinutes) => ({ offsetMinutes, sendAt: new Date(event.startsAt.getTime() - offsetMinutes * MINUTE) }));
  const possible = wanted.filter((r) => r.sendAt > now);
  if (possible.length > 0)
    await db.notification.createMany({
      data: possible.map((r) => ({ ...r, kind: "REMINDER" as const, audience: "REGISTRANTS" as const, eventId: event.id, subject: reminderSubject(event.title), message: REMINDER_MESSAGE })),
    });
  return { skippedReminders: wanted.length - possible.length };
}

/** Sự kiện đổi giờ hoặc đổi tên thì các thông báo chưa gửi đi theo. */
export async function syncEventNotifications(db: Db, event: EventTime) {
  const pending = await db.notification.findMany({ where: { eventId: event.id, status: "SCHEDULED", kind: { in: ["ANNOUNCE", "REMINDER"] } } });
  for (const n of pending)
    await db.notification.update({
      where: { id: n.id },
      data:
        n.kind === "REMINDER"
          ? { subject: reminderSubject(event.title), sendAt: new Date(event.startsAt.getTime() - (n.offsetMinutes ?? 0) * MINUTE) }
          : { subject: announceSubject(event.title) },
    });
}

export const cancelNotification = async (db: PrismaClient, id: number) =>
  (await db.notification.updateMany({ where: { id, status: "SCHEDULED" }, data: { status: "CANCELLED" } })).count === 1;

export const EVENT_CANCELLED = "Sự kiện đã huỷ";

/** Gửi lại email lỗi của một thông báo, trừ email đã hết ý nghĩa. */
export const retryFailed = async (db: PrismaClient, notificationId: number, now: Date) =>
  (
    await db.email.updateMany({
      where: {
        notificationId,
        status: "FAILED",
        lastError: { not: EVENT_CANCELLED },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      data: { status: "PENDING", attempts: 0, nextAttemptAt: now },
    })
  ).count;

export type Recipient = { email: string; unsubToken: string | null };

export async function findRecipients(db: Db, audience: NotificationAudience, eventId: number | null): Promise<Recipient[]> {
  if (audience === "MEMBERS") {
    const members = await db.member.findMany({
      where: { active: true, emailOptOut: false, email: { not: null } },
      select: { email: true, unsubToken: true },
      orderBy: { id: "asc" },
    });
    return members.map((m) => ({ email: m.email!, unsubToken: m.unsubToken }));
  }
  if (eventId === null) return [];
  const rows = await db.submission.findMany({
    where: { eventId, kind: "SIGNUP", status: { not: "REJECTED" }, email: { not: null } },
    select: { email: true },
    orderBy: { id: "asc" },
  });
  return [...new Set(rows.map((r) => r.email!))].map((email) => ({ email, unsubToken: null }));
}

type Composable = { subject: string; message: string; audience: NotificationAudience };
type FullEvent = MailEvent & IcsEvent;

/** Nội dung email của một thông báo. Dùng chung cho bản xem trước và bản gửi thật. */
export function composeNotification(n: Composable, event: FullEvent | null, unsubToken: string | null, siteUrl: string) {
  const isMembers = n.audience === "MEMBERS";
  const live = event && !event.cancelledAt ? event : null;
  const { html, text } = renderEmail(
    {
      heading: n.subject,
      message: n.message,
      // Link phòng họp chỉ gửi cho người đã đăng ký.
      event: event ? { ...event, joinUrl: isMembers || !live ? null : event.joinUrl } : undefined,
      button: live
        ? { label: isMembers ? "Xem và đăng ký" : "Xem chi tiết", url: `${siteUrl}/su-kien/${live.slug}` }
        : undefined,
      unsubscribeUrl: unsubToken ? `${siteUrl}/huy-nhan-tin?ma=${unsubToken}` : undefined,
    },
    siteUrl,
  );
  return {
    subject: n.subject,
    html,
    text,
    ics: event ? buildIcs([event], siteUrl) : null,
    // Nút "Huỷ đăng ký" của Gmail gọi thẳng địa chỉ này.
    unsubscribeUrl: unsubToken ? `${siteUrl}/api/huy-nhan-tin?ma=${unsubToken}` : null,
  };
}

/** Biến các thông báo đến giờ thành email trong hàng đợi. Nhiều tiến trình cùng chạy cũng chỉ một bên nhận việc. */
export async function expandDueNotifications(db: PrismaClient, now: Date, siteUrl: string, ownerEmail?: string): Promise<number> {
  const due = await db.notification.findMany({ where: { status: "SCHEDULED", sendAt: { lte: now } }, select: { id: true }, orderBy: { sendAt: "asc" }, take: 20 });
  let expanded = 0;
  for (const { id } of due) {
    await db.$transaction(
      async (tx) => {
        const { count } = await tx.notification.updateMany({ where: { id, status: "SCHEDULED" }, data: { status: "SENT", sentAt: now } });
        if (count === 0) return;
        const n = await tx.notification.findUniqueOrThrow({ where: { id }, include: { event: true } });
        const tiedToStart = n.kind !== "CUSTOM";
        if (tiedToStart && (!n.event || n.event.cancelledAt || n.event.startsAt <= now)) {
          await tx.notification.update({ where: { id }, data: { status: "CANCELLED", sentAt: null } });
          return;
        }
        const recipients = await findRecipients(tx, n.audience, n.eventId);
        // Một bản riêng thay vì cc vào từng email: chủ câu lạc bộ không nhận hàng trăm thư giống nhau,
        // và không bấm nhầm link ngừng nhận tin của hội viên.
        if (ownerEmail && recipients.length > 0 && !recipients.some((r) => r.email === ownerEmail)) recipients.push({ email: ownerEmail, unsubToken: null });
        await tx.email.createMany({
          data: recipients.map((r) => ({
            ...composeNotification(n, n.event, r.unsubToken, siteUrl),
            toAddress: r.email,
            notificationId: id,
            dedupeKey: `n${id}:${r.email}`.slice(0, 191),
            nextAttemptAt: now,
            createdAt: now,
            expiresAt: tiedToStart ? n.event!.startsAt : null,
          })),
          skipDuplicates: true,
        });
        await tx.notification.update({ where: { id }, data: { recipientCount: recipients.length } });
        expanded++;
      },
      { timeout: 30_000 },
    );
  }
  return expanded;
}
