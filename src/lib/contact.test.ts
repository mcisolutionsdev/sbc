import { describe, expect, it } from "vitest";
import { contactKey } from "./contact";

describe("contactKey", () => {
  it.each(["0912345678", "0912 345 678", "0912.345.678", "0912-345-678", "+84912345678", "+84 (0) 912 345 678", "84912345678", "0084912345678"])(
    "%s là cùng một số",
    (raw) => expect(contactKey(raw)).toBe("0912345678"),
  );

  it("email không phân biệt hoa thường và khoảng trắng ở hai đầu", () => {
    expect(contactKey("  An.Nguyen@Example.COM ")).toBe("an.nguyen@example.com");
  });

  it("nhận số nước ngoài có dấu +", () => {
    expect(contactKey("+65 9123 4567")).toBe("+6591234567");
  });

  it.each(["", "abc", "12345", "091234", "a@b", "a b@c.vn", "0912345678901234", "+", "gọi 0912345678"])(
    "%j không hợp lệ",
    (raw) => expect(contactKey(raw)).toBeNull(),
  );
});
