import { normalizeEmail } from "@/lib/contact";

export type Mailbox = { name: string; address: string };
export type MailConfig = { host: string; port: number; user: string; password: string; from: string; /** Chủ câu lạc bộ, nhận bản sao mọi email. */ owner: Mailbox | null };

/** Nhận "Tên <dia-chi@example.org>" hoặc chỉ địa chỉ. */
function parseMailbox(raw = ""): Mailbox | null {
  if (!raw.trim()) return null;
  const [, name = "", inner] = raw.match(/^(.*)<([^<>]*)>\s*$/) ?? [];
  const address = normalizeEmail(inner ?? raw);
  if (!address) throw new Error("MAIL_CC chưa đúng. Ví dụ: Nguyễn Văn An <an@example.org>");
  return { name: name.replace(/"/g, "").trim(), address };
}

/** null nghĩa là chưa cấu hình: web vẫn chạy, email nằm chờ trong hàng đợi. */
export function mailConfig(env: Record<string, string | undefined> = process.env): MailConfig | null {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: password } = env;
  if (!host || !user || !password) return null;
  return { host, user, password, port: Number(env.SMTP_PORT || 465), from: env.MAIL_FROM || `"SBC Đại Việt" <${user}>`, owner: parseMailbox(env.MAIL_CC) };
}
