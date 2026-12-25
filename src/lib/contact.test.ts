import { describe, expect, it } from "vitest";
import { normalizeEmail, normalizePhone } from "./contact";

describe("normalizePhone", () => {
  it.each(["0912345678", "0912 345 678", "0912.345.678", "0912-345-678", "+84912345678", "+84 (0) 912 345 678", "84912345678", "0084912345678"])(
    "%s là cùng một số",
    (raw) => expect(normalizePhone(raw)).toBe("0912345678"),
  );
  it("nhận số nước ngoài có dấu +", () => expect(normalizePhone("+65 9123 4567")).toBe("+6591234567"));
  it.each(["", "abc", "12345", "091234", "0912345678901234", "+", "gọi 0912345678"])("%j không hợp lệ", (raw) =>
    expect(normalizePhone(raw)).toBeNull(),
  );
});

describe("normalizeEmail", () => {
  it("không phân biệt hoa thường và khoảng trắng ở hai đầu", () =>
    expect(normalizeEmail("  An.Nguyen@Example.COM ")).toBe("an.nguyen@example.com"));
  // Xuống dòng, dấu phẩy và ngoặc nhọn có thể biến một địa chỉ thành nhiều người nhận.
  it.each(["", "a@b", "a b@c.vn", "a@b.vn,c@d.vn", "a@b.vn\nBcc: c@d.vn", "An <a@b.vn>", "a@b.vn;c@d.vn", "@b.vn", `${"a".repeat(190)}@b.vn`])(
    "%j không hợp lệ",
    (raw) => expect(normalizeEmail(raw)).toBeNull(),
  );
});
