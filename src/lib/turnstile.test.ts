import { expect, it } from "vitest";
import { turnstileConfig, verifyTurnstile } from "./turnstile";

const reply = (body: object) => async () => Response.json(body);

it("chỉ bật khi có đủ hai khoá", () => {
  expect(turnstileConfig({ TURNSTILE_SITE_KEY: "a" })).toBeNull();
  expect(turnstileConfig({ TURNSTILE_SECRET_KEY: "b" })).toBeNull();
  expect(turnstileConfig({ TURNSTILE_SITE_KEY: "a", TURNSTILE_SECRET_KEY: "b" })).toEqual({ siteKey: "a", secret: "b" });
});

it("chỉ cho qua khi Cloudflare xác nhận; thiếu mã thì từ chối mà không cần hỏi", async () => {
  expect(await verifyTurnstile("s", "ma", reply({ success: true }))).toBe(true);
  expect(await verifyTurnstile("s", "ma", reply({ success: false, "error-codes": ["timeout-or-duplicate"] }))).toBe(false);
  const never = async () => { throw new Error("không được gọi"); };
  for (const token of [undefined, "", "x".repeat(2049)]) expect(await verifyTurnstile("s", token, never)).toBe(false);
});

it("sai khoá bí mật hoặc mất kết nối thì ném lỗi, không coi khách là bot", async () => {
  await expect(verifyTurnstile("s", "ma", reply({ success: false, "error-codes": ["invalid-input-secret"] }))).rejects.toThrow("khoá bí mật");
  await expect(verifyTurnstile("s", "ma", async () => { throw new TypeError("fetch failed"); })).rejects.toThrow();
});
