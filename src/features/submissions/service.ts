import type { Event, Prisma, PrismaClient } from "@/generated/prisma/client";
import { isUniqueViolation } from "@/lib/form";
import { confirmationEmail } from "./confirmation";
import type { SubmissionInput } from "./schema";

/** `emailed` là false khi địa chỉ này đã nhận đủ số email xác nhận trong một giờ. */
export type SubmitResult = { ok: true; emailed: boolean } | { ok: false; error: string; field?: string };

/** Đủ rộng để cả phòng họp dùng chung một wifi vẫn đăng ký được. */
export const RATE_LIMIT = { max: 20, windowMs: 10 * 60 * 1000 } as const;
/** Chặn việc dùng form để dội email vào hộp thư người khác. */
export const CONFIRM_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 } as const;

const CONFIRM_KEY = "xac-nhan:";

export async function createSubmission(
  db: PrismaClient,
  input: SubmissionInput,
  { ipHash, now, siteUrl }: { ipHash: string; now: Date; siteUrl: string },
): Promise<SubmitResult> {
  const recent = await db.submission.count({
    where: { ipHash, createdAt: { gte: new Date(now.getTime() - RATE_LIMIT.windowMs) } },
  });
  if (recent >= RATE_LIMIT.max) return { ok: false, error: "Có quá nhiều lượt gửi. Vui lòng thử lại sau 10 phút." };

  const data: Prisma.SubmissionUncheckedCreateInput = {
    kind: input.kind,
    name: input.name,
    company: input.company,
    email: input.email,
    phone: input.phone,
    ipHash,
    createdAt: now,
  };
  let event: Event | null = null;

  if (input.kind === "SIGNUP") {
    event = await db.event.findUnique({ where: { id: input.eventId } });
    if (!event || event.startsAt <= now || event.attendeeCount !== null || event.cancelledAt !== null)
      return { ok: false, error: "Sự kiện này đã đóng đăng ký." };
    data.eventId = event.id;
    data.activeSignupKey = `${event.id}:${input.email}`;
  } else {
    data.note = input.note;
    if (input.kind === "TRADE") {
      data.partner = input.partner;
      data.dealRef = input.dealRef;
      data.dealDate = new Date(`${input.dealDate}T00:00:00Z`);
      data.dealValue = input.dealValue;
    }
  }

  try {
    // Hồ sơ và email xác nhận cùng lưu hoặc cùng không lưu. Việc gửi do hàng đợi lo, nên máy chủ
    // mail có hỏng thì đăng ký vẫn thành công.
    return await db.$transaction(async (tx) => {
      const { id } = await tx.submission.create({ data });
      const confirmed = await tx.email.count({
        where: { toAddress: input.email, createdAt: { gte: new Date(now.getTime() - CONFIRM_LIMIT.windowMs) }, dedupeKey: { startsWith: CONFIRM_KEY } },
      });
      if (confirmed >= CONFIRM_LIMIT.max) return { ok: true, emailed: false };
      await tx.email.create({
        data: { ...confirmationEmail(input.kind, event, siteUrl), toAddress: input.email, dedupeKey: `${CONFIRM_KEY}${id}`, nextAttemptAt: now, createdAt: now },
      });
      return { ok: true, emailed: true };
    });
  } catch (e) {
    if (input.kind === "SIGNUP" && isUniqueViolation(e)) return { ok: false, field: "email", error: "Email này đã đăng ký sự kiện." };
    throw e;
  }
}
