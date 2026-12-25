import { createHash, randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { hashPassword, verifyPassword } from "./password";

const WINDOW_MS = 15 * 60 * 1000;
export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_FAILURES = { pair: 10, ip: 30 } as const;

/** null nếu có ký tự lạ. MySQL coi "ádmin" và "admin" là một, nên chỉ nhận chữ không dấu. */
export function normalizeUsername(raw: string): string | null {
  const value = raw.trim().toLowerCase();
  return /^[a-z0-9._@+-]{3,191}$/.test(value) ? value : null;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

// Vẫn băm một lần khi tài khoản không tồn tại, để thời gian trả lời không cho biết tên nào có thật.
let decoy: Promise<string> | undefined;

type LoginResult = { ok: true; token: string; expiresAt: Date } | { ok: false; error: string };

export async function login(
  db: PrismaClient,
  input: { username: string; password: string; ipHash: string; now: Date },
): Promise<LoginResult> {
  const { ipHash, now } = input;
  const username = normalizeUsername(input.username) ?? "";
  const since = new Date(now.getTime() - WINDOW_MS);
  // Khoá theo cặp tên đăng nhập và IP, để người lạ không khoá được tài khoản của admin từ nơi khác.
  const pairKey = sha256(`pair:${username}:${ipHash}`);
  const ipKey = sha256(`ip:${ipHash}`);

  // Ghi trước rồi mới đếm, nên gửi dồn nhiều yêu cầu cùng lúc cũng không vượt được giới hạn.
  await db.loginFailure.createMany({ data: [pairKey, ipKey].map((key) => ({ key, createdAt: now })) });
  const [pair, ip] = await Promise.all(
    [pairKey, ipKey].map((key) => db.loginFailure.count({ where: { key, createdAt: { gte: since } } })),
  );
  if (pair! > MAX_FAILURES.pair || ip! > MAX_FAILURES.ip)
    return { ok: false, error: "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút." };

  const user = username ? await db.adminUser.findUnique({ where: { username } }) : null;
  decoy ??= hashPassword(randomBytes(16).toString("hex"));
  const matches = await verifyPassword(input.password, user?.passwordHash ?? (await decoy));
  if (!user || !matches) return { ok: false, error: "Tên đăng nhập hoặc mật khẩu không đúng." };

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_MS);
  await db.$transaction([
    db.loginFailure.deleteMany({ where: { OR: [{ key: pairKey }, { createdAt: { lt: since } }] } }),
    db.adminSession.deleteMany({ where: { expiresAt: { lte: now } } }),
    db.adminSession.create({ data: { tokenHash: sha256(token), userId: user.id, expiresAt } }),
  ]);
  return { ok: true, token, expiresAt };
}

export async function findSession(db: PrismaClient, token: string, now: Date) {
  const session = await db.adminSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { select: { id: true, email: true, name: true } } },
  });
  return session && session.expiresAt > now ? session.user : null;
}

export const endSession = (db: PrismaClient, token: string) =>
  db.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });

/** Tạo tài khoản, hoặc đặt lại mật khẩu và đăng xuất mọi nơi nếu tên đăng nhập đã có. */
export async function saveAdmin(db: PrismaClient, { password, ...profile }: { username: string; email: string; name: string; password: string }) {
  const passwordHash = await hashPassword(password);
  const user = await db.adminUser.upsert({
    where: { username: profile.username },
    create: { ...profile, passwordHash },
    update: { ...profile, passwordHash },
  });
  await db.adminSession.deleteMany({ where: { userId: user.id } });
}
