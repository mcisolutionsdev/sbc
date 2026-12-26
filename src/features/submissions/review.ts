import type { Event, Prisma, PrismaClient, Submission } from "@/generated/prisma/client";
import { addMemberFromJoin } from "@/features/members/service";
import { clubContact } from "@/lib/club-contact";
import { isUniqueViolation } from "@/lib/form";
import { siteUrl } from "@/lib/site";
import { resultEmail, type Outcome } from "./result-email";

export type ReviewResult = { ok: true; message: string } | { ok: false; error: string; field?: string };

const HANDLED: ReviewResult = { ok: false, error: "Hồ sơ này đã được xử lý." };

/** Chờ một chút rồi mới gửi, để bấm nhầm còn kịp chuyển về chờ duyệt. */
export const RESULT_DELAY_MS = 2 * 60 * 1000;
const EMAIL_NOTE = " Email báo kết quả sẽ được gửi sau 2 phút.";
const resultKey = (id: number) => `ket-qua:${id}:`;

/** Trả về câu báo cho người duyệt, rỗng nếu không gửi. */
async function queueResult(tx: Prisma.TransactionClient, s: Submission & { event: Event | null }, outcome: Outcome) {
  const now = new Date();
  if (!s.email || (s.event && (s.event.cancelledAt || s.event.startsAt <= now))) return "";
  await tx.email.create({
    data: {
      ...resultEmail(s.kind, outcome, s.event, clubContact(), siteUrl()),
      toAddress: s.email,
      dedupeKey: `${resultKey(s.id)}${now.getTime()}`,
      nextAttemptAt: new Date(now.getTime() + RESULT_DELAY_MS),
    },
  });
  return EMAIL_NOTE;
}

export async function approveSubmission(db: PrismaClient, id: number, proof: string | null): Promise<ReviewResult> {
  const s = await db.submission.findUnique({ where: { id }, include: { event: true } });
  if (!s || s.status !== "PENDING") return HANDLED;
  if (s.kind === "TRADE" && !proof) return { ok: false, field: "proof", error: "Vui lòng ghi căn cứ đối soát của hai bên." };
  try {
    return await db.$transaction(async (tx) => {
      const { count } = await tx.submission.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "APPROVED", ...(s.kind === "TRADE" && { proof, approvedDealRef: s.dealRef }) },
      });
      if (count === 0) return HANDLED;
      if (s.kind === "JOIN") {
        const existing = s.email ? await tx.member.findUnique({ where: { email: s.email }, select: { active: true } }) : null;
        await addMemberFromJoin(tx, s);
        const note = await queueResult(tx, s, existing?.active ? "MEMBER_AGAIN" : "APPROVED");
        return { ok: true, message: `Đã duyệt và thêm vào danh sách hội viên.${note}` };
      }
      return { ok: true, message: `Đã duyệt.${await queueResult(tx, s, "APPROVED")}` };
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: `Mã giao dịch ${s.dealRef} đã được ghi nhận ở một hồ sơ khác.` };
    throw e;
  }
}

export async function rejectSubmission(db: PrismaClient, id: number): Promise<ReviewResult> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.submission.updateMany({
      where: { id, status: "PENDING" },
      // Xoá khoá để người này đăng ký lại được.
      data: { status: "REJECTED", activeSignupKey: null },
    });
    if (count === 0) return HANDLED;
    const s = await tx.submission.findUniqueOrThrow({ where: { id }, include: { event: true } });
    return { ok: true, message: `Đã từ chối.${await queueResult(tx, s, "REJECTED")}` };
  });
}

/** Sửa khi bấm nhầm. Đơn gia nhập đã duyệt thì sửa trong danh sách hội viên. */
export async function reopenSubmission(db: PrismaClient, id: number): Promise<ReviewResult> {
  const s = await db.submission.findUnique({ where: { id } });
  if (!s || s.status === "PENDING") return HANDLED;
  if (s.kind === "JOIN" && s.status === "APPROVED")
    return { ok: false, error: "Đơn này đã thành hội viên. Vui lòng sửa trong danh sách hội viên." };
  try {
    await db.$transaction(async (tx) => {
      await tx.submission.update({
        where: { id },
        data: {
          status: "PENDING",
          approvedDealRef: null,
          ...(s.kind === "SIGNUP" && s.email && { activeSignupKey: `${s.eventId}:${s.email}` }),
        },
      });
      // Kết quả cũ chưa kịp gửi thì bỏ.
      await tx.email.deleteMany({ where: { status: "PENDING", dedupeKey: { startsWith: resultKey(id) } } });
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: "Người này đã có một đăng ký khác cho sự kiện." };
    throw e;
  }
  return { ok: true, message: "Đã chuyển về chờ duyệt." };
}
