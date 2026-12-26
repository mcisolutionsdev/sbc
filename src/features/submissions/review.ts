import type { PrismaClient } from "@/generated/prisma/client";
import { addMemberFromJoin } from "@/features/members/service";
import { clubContact } from "@/lib/club-contact";
import { isUniqueViolation } from "@/lib/form";
import { siteUrl } from "@/lib/site";
import { welcomeEmail } from "./welcome";

export type ReviewResult = { ok: true; message: string } | { ok: false; error: string; field?: string };

const HANDLED: ReviewResult = { ok: false, error: "Hồ sơ này đã được xử lý." };

export async function approveSubmission(db: PrismaClient, id: number, proof: string | null): Promise<ReviewResult> {
  const s = await db.submission.findUnique({ where: { id } });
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
        // Người đang là hội viên gửi đơn lần nữa thì không chào mừng lại.
        if (!s.email || existing?.active) return { ok: true, message: "Đã duyệt và thêm vào danh sách hội viên." };
        await tx.email.create({ data: { ...welcomeEmail(clubContact(), siteUrl()), toAddress: s.email, dedupeKey: `chao-mung:${id}` } });
        return { ok: true, message: "Đã duyệt và thêm vào danh sách hội viên. Email chào mừng sẽ được gửi trong ít phút." };
      }
      return { ok: true, message: "Đã duyệt." };
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: `Mã giao dịch ${s.dealRef} đã được ghi nhận ở một hồ sơ khác.` };
    throw e;
  }
}

export async function rejectSubmission(db: PrismaClient, id: number): Promise<ReviewResult> {
  const { count } = await db.submission.updateMany({
    where: { id, status: "PENDING" },
    // Xoá khoá để người này đăng ký lại được.
    data: { status: "REJECTED", activeSignupKey: null },
  });
  return count === 0 ? HANDLED : { ok: true, message: "Đã từ chối." };
}

/** Sửa khi bấm nhầm. Đơn gia nhập đã duyệt thì sửa trong danh sách hội viên. */
export async function reopenSubmission(db: PrismaClient, id: number): Promise<ReviewResult> {
  const s = await db.submission.findUnique({ where: { id } });
  if (!s || s.status === "PENDING") return HANDLED;
  if (s.kind === "JOIN" && s.status === "APPROVED")
    return { ok: false, error: "Đơn này đã thành hội viên. Vui lòng sửa trong danh sách hội viên." };
  try {
    await db.submission.update({
      where: { id },
      data: {
        status: "PENDING",
        approvedDealRef: null,
        ...(s.kind === "SIGNUP" && s.email && { activeSignupKey: `${s.eventId}:${s.email}` }),
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: "Người này đã có một đăng ký khác cho sự kiện." };
    throw e;
  }
  return { ok: true, message: "Đã chuyển về chờ duyệt." };
}
