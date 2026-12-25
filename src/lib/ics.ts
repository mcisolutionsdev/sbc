export type IcsEvent = {
  id: number;
  slug: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  place: string;
  updatedAt: Date;
  cancelledAt: Date | null;
};

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Chuẩn iCalendar giới hạn 75 byte mỗi dòng, tính theo byte chứ không theo ký tự. */
function fold(line: string) {
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = Buffer.byteLength(char);
    if (size + bytes > 74) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  return [...parts, current].join("\r\n ");
}

export function buildIcs(events: IcsEvent[], siteUrl: string, name = "SBC Đại Việt") {
  const host = new URL(siteUrl).hostname;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SBC Dai Viet//Lich//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(name)}`,
    "X-WR-TIMEZONE:Asia/Ho_Chi_Minh",
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:su-kien-${e.id}@${host}`,
      `DTSTAMP:${stamp(e.updatedAt)}`,
      `LAST-MODIFIED:${stamp(e.updatedAt)}`,
      // Số thứ tự tăng dần để ứng dụng lịch cập nhật bản đã lưu.
      `SEQUENCE:${Math.floor(e.updatedAt.getTime() / 1000) % 2 ** 31}`,
      `DTSTART:${stamp(e.startsAt)}`,
      `DTEND:${stamp(e.endsAt)}`,
      `SUMMARY:${escapeText(e.title)}`,
      `LOCATION:${escapeText(e.place)}`,
      `URL:${siteUrl}/su-kien/${e.slug}`,
      `STATUS:${e.cancelledAt ? "CANCELLED" : "CONFIRMED"}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
