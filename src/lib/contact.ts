/** Chỉ nhận đúng một địa chỉ. Từ chối ký tự có thể tách thành nhiều người nhận. */
const EMAIL = /^[a-z0-9._%+'-]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

export function normalizeEmail(raw: string): string | null {
  const value = raw.trim().toLowerCase();
  return value.length <= 191 && EMAIL.test(value) ? value : null;
}

/** Đưa số điện thoại về một dạng duy nhất, null nếu không hợp lệ. */
export function normalizePhone(raw: string): string | null {
  const value = raw.trim();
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
