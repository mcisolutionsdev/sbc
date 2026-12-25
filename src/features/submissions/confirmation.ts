import type { Event } from "@/generated/prisma/client";
import { renderEmail } from "@/features/mail/template";
import { buildIcs } from "@/lib/ics";
import type { Kind } from "./schema";

const RECEIVED: Record<Exclude<Kind, "SIGNUP">, { subject: string; message: string }> = {
  JOIN: {
    subject: "SBC Đại Việt đã nhận đơn gia nhập",
    message: "Cảm ơn anh chị đã quan tâm tới SBC Đại Việt.\n\nBan Điều hành sẽ xem đơn và liên hệ qua email hoặc số điện thoại anh chị đã để lại.",
  },
  NEED: {
    subject: "SBC Đại Việt đã nhận nhu cầu giao thương",
    message: "Cảm ơn anh chị đã gửi nhu cầu kết nối.\n\nBan Điều hành sẽ xem nội dung và liên hệ để giới thiệu đối tác phù hợp trong câu lạc bộ.",
  },
  TRADE: {
    subject: "SBC Đại Việt đã nhận thông tin giao dịch",
    message: "Cảm ơn anh chị đã báo kết quả giao thương.\n\nGiá trị giao dịch được ghi nhận sau khi Ban Điều hành kiểm tra xác nhận của cả hai bên.",
  },
};

/**
 * Nội dung chỉ gồm câu chữ của CLB, không chép lại gì người gửi đã nhập. Ai cũng có thể điền
 * email của người khác vào form, nên không để form thành công cụ gửi lời nhắn tuỳ ý.
 */
export function confirmationEmail(kind: Kind, event: Event | null, siteUrl: string) {
  if (kind === "SIGNUP" && event) {
    const subject = `Đăng ký thành công: ${event.title}`;
    const { html, text } = renderEmail(
      {
        heading: "Đăng ký thành công",
        message: "Cảm ơn anh chị đã đăng ký. SBC Đại Việt đã ghi nhận một chỗ cho anh chị tại chương trình dưới đây.\n\nTệp lịch đính kèm giúp anh chị lưu giờ vào điện thoại. Nếu không tham dự được, vui lòng trả lời email này.",
        event,
        button: { label: "Xem chi tiết", url: `${siteUrl}/su-kien/${event.slug}` },
      },
      siteUrl,
    );
    return { subject, html, text, ics: buildIcs([event], siteUrl), expiresAt: event.startsAt };
  }
  const { subject, message } = RECEIVED[kind as Exclude<Kind, "SIGNUP">];
  const { html, text } = renderEmail({ heading: subject, message, button: { label: "Xem lịch hoạt động", url: `${siteUrl}/lich` } }, siteUrl);
  return { subject, html, text, ics: null, expiresAt: null };
}
