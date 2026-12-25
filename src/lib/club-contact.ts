import { normalizeEmail, normalizePhone } from "./contact";

export type ClubContact = { name: string; phone: { label: string; href: string } | null; email: string | null };

/** Người liên hệ hiện công khai ở chân trang và trang giới thiệu. Chưa điền tên thì không hiện gì. */
export function clubContact(env: Record<string, string | undefined> = process.env): ClubContact | null {
  const name = env.CONTACT_NAME?.trim();
  if (!name) return null;
  const phone = normalizePhone(env.CONTACT_PHONE ?? "");
  // 0912345678 → 0912 345 678
  return {
    name,
    phone: phone ? { label: phone.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3"), href: `tel:${phone.replace(/^0/, "+84")}` } : null,
    email: normalizeEmail(env.CONTACT_EMAIL ?? ""),
  };
}
