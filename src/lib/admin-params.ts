/** Số nguyên dương từ địa chỉ trang, null nếu không hợp lệ. */
export const parseId = (raw: unknown) => (typeof raw === "string" && /^[1-9]\d{0,8}$/.test(raw) ? Number(raw) : null);

export const parsePage = (raw: unknown) => parseId(raw) ?? 1;

export const pick = <T extends string>(raw: unknown, allowed: readonly T[]) => allowed.find((v) => v === raw) ?? null;

export const parseQuery = (raw: unknown) => (typeof raw === "string" ? raw.trim().slice(0, 100) : "");

export function withParams(path: string, params: Record<string, string | number | null | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, String(value));
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}
