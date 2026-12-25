import { randomBytes } from "node:crypto";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { MemberInput, MemberRow } from "./schema";

export const newUnsubToken = () => randomBytes(24).toString("base64url");

export async function saveMember(db: PrismaClient, id: number | null, input: MemberInput) {
  if (id === null) return db.member.create({ data: { ...input, unsubToken: newUnsubToken() } });
  return db.member.update({ where: { id }, data: input });
}

/** Thêm người chưa có. Email đã có trong danh sách thì bỏ qua, không ghi đè. */
export async function importMembers(db: PrismaClient, rows: MemberRow[]) {
  const { count } = await db.member.createMany({
    data: rows.map((r) => ({ ...r, unsubToken: newUnsubToken() })),
    skipDuplicates: true,
  });
  return { added: count, skipped: rows.length - count };
}

/** Khi duyệt đơn gia nhập. Người đã có trong danh sách thì kích hoạt lại, không tạo trùng. */
export async function addMemberFromJoin(
  tx: Prisma.TransactionClient,
  s: { id: number; name: string; company: string; email: string | null; phone: string | null },
) {
  const data = { name: s.name, company: s.company, email: s.email, phone: s.phone, submissionId: s.id, unsubToken: newUnsubToken() };
  if (!s.email) return tx.member.create({ data });
  return tx.member.upsert({ where: { email: s.email }, create: data, update: { active: true } });
}

/** true nếu mã đúng, kể cả khi đã ngừng nhận từ trước. */
export async function unsubscribe(db: PrismaClient, token: string) {
  if (!token || token.length > 64) return false;
  const member = await db.member.findUnique({ where: { unsubToken: token }, select: { id: true } });
  if (!member) return false;
  await db.member.update({ where: { id: member.id }, data: { emailOptOut: true } });
  return true;
}
