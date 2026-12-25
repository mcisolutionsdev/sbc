import { expect, it } from "vitest";
import { fromVn } from "./dates";
import { buildIcs } from "./ics";

const event = {
  id: 7, slug: "a", title: "Gặp gỡ; kết nối, giao thương\nBEGIN:VALARM", place: "Hà Nội", cancelledAt: null,
  startsAt: fromVn("2027-06-01", "07:30"), endsAt: fromVn("2027-06-01", "09:00"), updatedAt: new Date("2027-01-01T00:00:00Z"),
};

it("ghi đúng giờ UTC và mã hoá ký tự đặc biệt", () => {
  const ics = buildIcs([event], "https://sbc.example").replace(/\r\n /g, "");
  expect(ics).toContain("DTSTART:20270601T003000Z\r\n");
  expect(ics).toContain("SUMMARY:Gặp gỡ\\; kết nối\\, giao thương\\nBEGIN:VALARM\r\n");
  expect(ics).toContain("UID:su-kien-7@sbc.example\r\n");
  expect(ics).toContain("STATUS:CONFIRMED");
  expect(buildIcs([{ ...event, cancelledAt: new Date() }], "https://sbc.example")).toContain("STATUS:CANCELLED");
});

it("không dòng nào quá 75 byte và không cắt đôi chữ có dấu", () => {
  const ics = buildIcs([{ ...event, title: "Kết nối giao thương liên câu lạc bộ ".repeat(6) }], "https://sbc.example");
  for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  expect(ics.replace(/\r\n /g, "")).toContain("Kết nối giao thương liên câu lạc bộ ".repeat(6).trimEnd());
});
