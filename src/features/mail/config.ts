export type MailConfig = { host: string; port: number; user: string; password: string; from: string };

/** null nghĩa là chưa cấu hình: web vẫn chạy, email nằm chờ trong hàng đợi. */
export function mailConfig(env: Record<string, string | undefined> = process.env): MailConfig | null {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: password } = env;
  if (!host || !user || !password) return null;
  return { host, user, password, port: Number(env.SMTP_PORT || 465), from: env.MAIL_FROM || `"SBC Đại Việt" <${user}>` };
}
