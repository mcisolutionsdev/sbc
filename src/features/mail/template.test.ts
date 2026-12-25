import { expect, it } from "vitest";
import { fromVn } from "@/lib/dates";
import { renderEmail } from "./template";

const site = "https://sbc.example";

it("mã hoá mọi nội dung nhập vào", () => {
  const { html } = renderEmail({ heading: "<img src=x>", message: 'Chào "bạn" <script>', button: { label: "Xem", url: `${site}/?a="b` } }, site);
  expect(html).not.toMatch(/<script>|<img src=x>|\?a="b/);
});

it("có đủ thông tin sự kiện ở cả bản HTML và bản chữ thường", () => {
  const event = { slug: "a", title: "Kết nối giao thương", startsAt: fromVn("2027-06-19", "08:00"), endsAt: fromVn("2027-06-19", "12:00"), place: "Hà Nội", joinUrl: "https://meet.example/abc" };
  const { html, text } = renderEmail({ heading: "Nhắc lịch", message: "Đoạn 1\n\nĐoạn 2", event, unsubscribeUrl: `${site}/huy` }, site);
  for (const part of ["Kết nối giao thương", "Thứ Bảy, 19/06/2027", "08:00 – 12:00", "Hà Nội", "https://meet.example/abc", `${site}/huy`]) {
    expect(html).toContain(part);
    expect(text).toContain(part);
  }
});
