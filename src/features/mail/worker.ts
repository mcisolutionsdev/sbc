import type { PrismaClient } from "@/generated/prisma/client";
import { expandDueNotifications } from "@/features/notifications/service";
import { classifyError, errorText, type Send } from "./transport";

const MINUTE = 60 * 1000;
export const MAX_ATTEMPTS = 5;
/** Mỗi lượt chỉ gửi một ít, để không vượt giới hạn của nhà cung cấp mail. */
export const BATCH = 20;
const STALE_MS = 10 * MINUTE;
const SERVER_RETRY_MS = 5 * MINUTE;

type Options = { now: () => Date; siteUrl: string; send: Send; /** Nhận một bản của mỗi thông báo hàng loạt. */ ownerEmail?: string };
export type TickResult = { sent: number; failed: number; serverError: string | null };

export async function runMailTick(db: PrismaClient, { now, siteUrl, send, ownerEmail }: Options): Promise<TickResult> {
  await expandDueNotifications(db, now(), siteUrl, ownerEmail);

  // Email kẹt ở "đang gửi" vì máy chủ tắt giữa chừng thì đưa lại vào hàng đợi.
  await db.email.updateMany({
    where: { status: "SENDING", lockedAt: { lt: new Date(now().getTime() - STALE_MS) } },
    data: { status: "PENDING", lockedAt: null },
  });
  await db.email.updateMany({
    where: { status: "PENDING", expiresAt: { lte: now() } },
    data: { status: "FAILED", lastError: "Quá giờ gửi" },
  });

  const result: TickResult = { sent: 0, failed: 0, serverError: null };
  const queue = await db.email.findMany({
    where: { status: "PENDING", nextAttemptAt: { lte: now() } },
    // Email xác nhận (không thuộc thông báo nào) đi trước, không phải chờ hết một đợt gửi hàng loạt.
    orderBy: [{ notificationId: "asc" }, { nextAttemptAt: "asc" }, { id: "asc" }],
    take: BATCH,
  });
  for (const email of queue) {
    const claim = await db.email.updateMany({ where: { id: email.id, status: "PENDING" }, data: { status: "SENDING", lockedAt: now() } });
    if (claim.count === 0) continue;
    try {
      await send(email);
    } catch (e) {
      const kind = classifyError(e);
      const lastError = errorText(e);
      if (kind === "server") {
        // Máy chủ mail hỏng hoặc sai mật khẩu: không phải lỗi của người nhận nên không tính lượt, và dừng cả lượt này.
        await db.email.update({ where: { id: email.id }, data: { status: "PENDING", lockedAt: null, lastError, nextAttemptAt: new Date(now().getTime() + SERVER_RETRY_MS) } });
        return { ...result, serverError: lastError };
      }
      const attempts = email.attempts + 1;
      const giveUp = kind === "recipient-permanent" || attempts >= MAX_ATTEMPTS;
      await db.email.update({
        where: { id: email.id },
        data: { status: giveUp ? "FAILED" : "PENDING", lockedAt: null, attempts, lastError, nextAttemptAt: new Date(now().getTime() + 5 ** attempts * MINUTE) },
      });
      if (giveUp) result.failed++;
      continue;
    }
    await db.email.update({ where: { id: email.id }, data: { status: "SENT", sentAt: now(), lockedAt: null, lastError: null, attempts: email.attempts + 1 } });
    result.sent++;
  }
  return result;
}
