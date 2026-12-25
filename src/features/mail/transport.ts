import nodemailer from "nodemailer";
import type { MailConfig } from "./config";

export type OutgoingEmail = {
  id: number;
  toAddress: string;
  subject: string;
  html: string;
  text: string;
  ics: string | null;
  unsubscribeUrl: string | null;
};
export type Send = (email: OutgoingEmail) => Promise<void>;

const LOCAL = new Set(["localhost", "127.0.0.1", "::1"]);

export function createSender(config: MailConfig): { send: Send; close: () => void } {
  const domain = config.user.split("@")[1] ?? config.host;
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    // Cổng khác 465 phải nâng lên TLS trước khi gửi mật khẩu, trừ máy chủ thử trên cùng máy.
    requireTLS: !LOCAL.has(config.host),
    auth: { user: config.user, pass: config.password },
    pool: true,
    maxConnections: 1,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return {
    async send(email) {
      await transport.sendMail({
        from: config.from,
        // Dạng đối tượng để địa chỉ không bị tách thành nhiều người nhận.
        to: { name: "", address: email.toAddress },
        subject: email.subject,
        text: email.text,
        html: email.html,
        // Giữ nguyên khi gửi lại, để hộp thư nhận ra đây là cùng một email.
        messageId: `<sbc-${email.id}@${domain}>`,
        headers: {
          "Auto-Submitted": "auto-generated",
          ...(email.unsubscribeUrl && { "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }),
        },
        ...(email.unsubscribeUrl && {
          list: { unsubscribe: email.unsubscribeUrl },
        }),
        ...(email.ics && { icalEvent: { method: "PUBLISH", filename: "lich.ics", content: email.ics } }),
      });
    },
    close: () => transport.close(),
  };
}

type SmtpError = { responseCode?: number; code?: string; message?: string };

/** Lỗi của riêng người nhận (địa chỉ sai, hộp thư đầy) hay lỗi của cả máy chủ mail. */
export function classifyError(e: unknown): "recipient-permanent" | "recipient-temporary" | "server" {
  const { responseCode, code } = (e ?? {}) as SmtpError;
  if (code === "EENVELOPE" || code === "EMESSAGE") return (responseCode ?? 500) >= 500 ? "recipient-permanent" : "recipient-temporary";
  return "server";
}

export const errorText = (e: unknown) => String((e as SmtpError)?.message ?? e).slice(0, 500);
