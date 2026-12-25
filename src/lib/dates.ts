/** Việt Nam dùng cố định UTC+7, không có giờ mùa hè. */
const OFFSET_MS = 7 * 60 * 60 * 1000;

const shifted = (d: Date) => new Date(d.getTime() + OFFSET_MS).toISOString();

/** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD. */
export const vnDate = (d: Date) => shifted(d).slice(0, 10);

/** Giờ theo giờ Việt Nam, dạng HH:mm. */
export const vnTime = (d: Date) => shifted(d).slice(11, 16);

/** ISO 8601 kèm múi giờ, dùng cho dữ liệu có cấu trúc. */
export const isoVn = (d: Date) => `${shifted(d).slice(0, 19)}+07:00`;

export const fromVn = (day: string, time = "00:00") => new Date(`${day}T${time}:00+07:00`);

const pad = (n: number) => String(n).padStart(2, "0");

export function monthRange(year: number, month: number) {
  const next = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
  return { gte: fromVn(`${year}-${pad(month)}-01`), lt: fromVn(`${next.y}-${pad(next.m)}-01`) };
}

export function yearRange(year: number) {
  return { gte: fromVn(`${year}-01-01`), lt: fromVn(`${year + 1}-01-01`) };
}

/** Các ô của tờ lịch, bắt đầu từ thứ Hai. Ô trống là null. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function isValidDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}

/** 2027-06-03 thành 03/06/2027. */
export const formatDate = (day: string) => day.split("-").reverse().join("/");

export const monthOf = (day: string) => Number(day.slice(5, 7));
export const yearOf = (day: string) => Number(day.slice(0, 4));

const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
export const weekday = (day: string) => WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()] ?? "";
