import type { Event } from "@/generated/prisma/client";
import { renderEmail } from "@/features/mail/template";
import type { ClubContact } from "@/lib/club-contact";
import type { Kind } from "./schema";

/** MEMBER_AGAIN: người đang là hội viên gửi đơn gia nhập thêm lần nữa. */
export type Outcome = "APPROVED" | "REJECTED" | "MEMBER_AGAIN";

const CONTENT: Record<Kind, Record<"APPROVED" | "REJECTED", { subject: string; message: string }>> = {
  JOIN: {
    APPROVED: {
      subject: "Chào mừng anh chị gia nhập SBC Đại Việt",
      message: "Ban Điều hành đã duyệt đơn gia nhập. Từ hôm nay anh chị là hội viên của SBC Đại Việt.\n\nLịch sinh hoạt và các chương trình giao thương được cập nhật trên website. Anh chị cũng sẽ nhận email khi câu lạc bộ có thông báo cho hội viên.",
    },
    REJECTED: {
      subject: "Kết quả đơn gia nhập SBC Đại Việt",
      message: "Cảm ơn anh chị đã quan tâm và gửi đơn gia nhập.\n\nSau khi xem xét, Ban Điều hành chưa thể tiếp nhận đơn lần này. Anh chị vẫn có thể tham dự các chương trình mở của câu lạc bộ và gửi lại đơn vào dịp khác.",
    },
  },
  NEED: {
    APPROVED: {
      subject: "Nhu cầu giao thương của anh chị đã được duyệt",
      message: "Ban Điều hành đã duyệt nhu cầu kết nối anh chị gửi tới SBC Đại Việt.\n\nCâu lạc bộ sẽ liên hệ khi có đối tác phù hợp để giới thiệu.",
    },
    REJECTED: {
      subject: "Kết quả xem xét nhu cầu giao thương",
      message: "Cảm ơn anh chị đã gửi nhu cầu kết nối tới SBC Đại Việt.\n\nSau khi xem xét, Ban Điều hành chưa thể hỗ trợ nhu cầu này. Anh chị có thể gửi lại với thông tin chi tiết hơn.",
    },
  },
  TRADE: {
    APPROVED: {
      subject: "Giao dịch của anh chị đã được ghi nhận",
      message: "Ban Điều hành đã đối soát và ghi nhận giao dịch anh chị báo về.\n\nCảm ơn anh chị đã đóng góp vào kết quả giao thương chung của SBC Đại Việt.",
    },
    REJECTED: {
      subject: "Kết quả đối soát giao dịch",
      message: "Cảm ơn anh chị đã báo kết quả giao thương.\n\nBan Điều hành chưa đủ căn cứ để ghi nhận giao dịch này. Anh chị có thể gửi lại khi có xác nhận của cả hai bên.",
    },
  },
  SIGNUP: {
    APPROVED: {
      subject: "Đăng ký tham dự đã được duyệt",
      message: "Ban Điều hành đã duyệt đăng ký của anh chị. Hẹn gặp anh chị tại chương trình dưới đây.\n\nNếu không tham dự được, vui lòng báo lại để câu lạc bộ sắp xếp chỗ.",
    },
    REJECTED: {
      subject: "Kết quả đăng ký tham dự",
      message: "Cảm ơn anh chị đã đăng ký chương trình dưới đây.\n\nRất tiếc, Ban Điều hành chưa thể sắp xếp chỗ cho anh chị lần này. Mong gặp anh chị ở chương trình tiếp theo.",
    },
  },
};

const MEMBER_AGAIN = {
  subject: "Anh chị đã là hội viên SBC Đại Việt",
  message: "Ban Điều hành đã nhận và duyệt đơn anh chị vừa gửi. Anh chị hiện đã là hội viên của SBC Đại Việt nên không cần làm gì thêm.",
};

/** Báo kết quả duyệt. Cũng như email xác nhận, không chép lại gì người gửi đã nhập. */
export function resultEmail(kind: Kind, outcome: Outcome, event: Event | null, contact: ClubContact | null, siteUrl: string) {
  const { subject, message } = outcome === "MEMBER_AGAIN" ? MEMBER_AGAIN : CONTENT[kind][outcome];
  const reach = contact && [contact.phone?.label, contact.email].filter(Boolean).join(", ");
  const help = reach ? `Cần hỗ trợ, anh chị liên hệ ${contact.name}: ${reach}.` : "Cần hỗ trợ, anh chị trả lời email này.";
  const { html, text } = renderEmail(
    {
      heading: subject,
      message: `${message}\n\n${help}`,
      // Người bị từ chối không nhận link vào phòng họp.
      event: event ? { ...event, joinUrl: outcome === "APPROVED" ? event.joinUrl : null } : undefined,
      button: { label: "Xem lịch hoạt động", url: `${siteUrl}/lich` },
    },
    siteUrl,
  );
  return { subject: event ? `${subject}: ${event.title}` : subject, html, text, expiresAt: event?.startsAt ?? null };
}
