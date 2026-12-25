import type { PrismaClient } from "@/generated/prisma/client";
import type { SubmissionInput } from "./schema";

export type SubmitResult = { ok: true } | { ok: false; error: string; field?: string };

/** Đủ rộng để cả phòng họp dùng chung một wifi vẫn đăng ký được. */
export const RATE_LIMIT = { max: 20, windowMs: 10 * 60 * 1000 } as const;

const isUniqueViolation = (e: unknown) => typeof e === "object" && e !== null && "code" in e && e.code === "P2002";

export async function createSubmission(
  db: PrismaClient,
  input: SubmissionInput,
  { ipHash, now }: { ipHash: string; now: Date },
): Promise<SubmitResult> {
  const recent = await db.submission.count({
    where: { ipHash, createdAt: { gte: new Date(now.getTime() - RATE_LIMIT.windowMs) } },
  });
  if (recent >= RATE_LIMIT.max) return { ok: false, error: "Có quá nhiều lượt gửi. Vui lòng thử lại sau 10 phút." };

  const common = {
    kind: input.kind,
    name: input.name,
    company: input.company,
    contact: input.contact,
    ipHash,
    createdAt: now,
  };

  if (input.kind === "SIGNUP") {
    const event = await db.event.findUnique({ where: { id: input.eventId } });
    if (!event || event.startsAt <= now || event.attendeeCount !== null)
      return { ok: false, error: "Sự kiện này đã đóng đăng ký." };
    try {
      await db.submission.create({
        data: { ...common, eventId: event.id, activeSignupKey: `${event.id}:${input.contactKey}` },
      });
    } catch (e) {
      if (isUniqueViolation(e)) return { ok: false, field: "contact", error: "Liên hệ này đã đăng ký sự kiện." };
      throw e;
    }
    return { ok: true };
  }

  await db.submission.create({
    data: {
      ...common,
      note: input.note,
      ...(input.kind === "TRADE" && {
        partner: input.partner,
        dealRef: input.dealRef,
        dealDate: new Date(`${input.dealDate}T00:00:00Z`),
        dealValue: input.dealValue,
      }),
    },
  });
  return { ok: true };
}
