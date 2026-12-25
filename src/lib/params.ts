export function parseMonth(raw: unknown, fallback: number): number {
  if (typeof raw !== "string" || !/^\d{1,2}$/.test(raw)) return fallback;
  const month = Number(raw);
  return month >= 1 && month <= 12 ? month : fallback;
}

/** Năm hiện tại nếu đã có dữ liệu, không thì năm sắp tới gần nhất, cuối cùng là năm gần đây nhất. */
export function resolveYear(years: number[], current: number): number {
  if (years.length === 0 || years.includes(current)) return current;
  const upcoming = years.filter((y) => y > current);
  return upcoming.length > 0 ? Math.min(...upcoming) : Math.max(...years);
}
