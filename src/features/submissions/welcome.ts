import { renderEmail } from "@/features/mail/template";
import type { ClubContact } from "@/lib/club-contact";

/** Gửi cho hội viên mới khi Ban Điều hành duyệt đơn gia nhập. */
export function welcomeEmail(contact: ClubContact | null, siteUrl: string) {
  const subject = "Chào mừng anh chị gia nhập SBC Đại Việt";
  const reach = contact && [contact.phone?.label, contact.email].filter(Boolean).join(", ");
  const message = [
    "Ban Điều hành đã duyệt đơn gia nhập. Từ hôm nay anh chị là hội viên của SBC Đại Việt.",
    "Lịch sinh hoạt và các chương trình giao thương được cập nhật trên website. Anh chị cũng sẽ nhận email khi câu lạc bộ có thông báo cho hội viên.",
    reach ? `Cần hỗ trợ, anh chị liên hệ ${contact.name}: ${reach}.` : "Cần hỗ trợ, anh chị trả lời email này.",
  ].join("\n\n");
  return { subject, ...renderEmail({ heading: subject, message, button: { label: "Xem lịch hoạt động", url: `${siteUrl}/lich` } }, siteUrl) };
}
