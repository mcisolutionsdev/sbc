import { expect, it } from "vitest";
import type { Event } from "@/generated/prisma/client";
import { resultEmail } from "./result-email";
import { KINDS } from "./schema";

const url = "https://sbc.example";
const event = { slug: "a", title: "Cà phê", startsAt: new Date("2027-06-19T01:00:00Z"), endsAt: new Date("2027-06-19T03:00:00Z"), place: "Hà Nội", joinUrl: "https://meet.example/x" } as Event;

it("có link lịch và người liên hệ", () => {
  const contact = { name: "An", phone: { label: "0912 345 678", href: "tel:+84912345678" }, email: "an@example.org" };
  const { html, text } = resultEmail("JOIN", "APPROVED", null, contact, url);
  expect(html).toContain(`${url}/lich`);
  expect(text).toContain("liên hệ An: 0912 345 678, an@example.org.");
});

it("chưa có người liên hệ thì mời trả lời email", () => {
  expect(resultEmail("JOIN", "APPROVED", null, null, url).text).toContain("trả lời email này");
  expect(resultEmail("JOIN", "APPROVED", null, { name: "An", phone: null, email: null }, url).text).toContain("trả lời email này");
});

it("mỗi loại đơn và mỗi kết quả có tiêu đề riêng", () => {
  const subjects = KINDS.flatMap((k) => (["APPROVED", "REJECTED"] as const).map((o) => resultEmail(k, o, null, null, url).subject));
  expect(new Set(subjects).size).toBe(8);
});

it("chỉ người được duyệt mới thấy link vào phòng họp", () => {
  expect(resultEmail("SIGNUP", "APPROVED", event, null, url).text).toContain("meet.example");
  const rejected = resultEmail("SIGNUP", "REJECTED", event, null, url);
  expect(rejected.text + rejected.html).not.toContain("meet.example");
  expect(rejected.expiresAt).toEqual(event.startsAt);
});
