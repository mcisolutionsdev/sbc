const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s.]+$/;

/**
 * Đưa số điện thoại hoặc email về một dạng duy nhất để so trùng.
 * Trả về null nếu không phải thông tin liên hệ hợp lệ.
 */
export function contactKey(raw: string): string | null {
  const value = raw.trim();
  if (value.includes("@")) return EMAIL.test(value) ? value.toLowerCase() : null;
  if (!/^\+?[\d\s.()-]+$/.test(value)) return null;

  let digits = value.replace(/\D/g, "");
  let international = value.startsWith("+");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
    international = true;
  }
  if (digits.startsWith("84") && (international || digits.length === 11)) {
    digits = `0${digits.slice(2).replace(/^0/, "")}`;
    international = false;
  }
  if (international) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  return /^0\d{9,10}$/.test(digits) ? digits : null;
}
