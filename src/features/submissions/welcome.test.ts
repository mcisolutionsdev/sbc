import { expect, it } from "vitest";
import { welcomeEmail } from "./welcome";

const url = "https://sbc.example";

it("email chào mừng có link lịch và người liên hệ", () => {
  const { html, text } = welcomeEmail({ name: "An", phone: { label: "0912 345 678", href: "tel:+84912345678" }, email: "an@example.org" }, url);
  expect(html).toContain(`${url}/lich`);
  expect(text).toContain("liên hệ An: 0912 345 678, an@example.org.");
});

it("chưa có người liên hệ thì mời trả lời email", () => {
  expect(welcomeEmail(null, url).text).toContain("trả lời email này");
  expect(welcomeEmail({ name: "An", phone: null, email: null }, url).text).toContain("trả lời email này");
});
