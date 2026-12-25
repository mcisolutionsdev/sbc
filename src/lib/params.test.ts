import { describe, expect, it } from "vitest";
import { parseMonth, resolveYear } from "./params";

describe("parseMonth", () => {
  it.each([["1", 1], ["12", 12], ["06", 6]])("%s hợp lệ", (raw, month) => expect(parseMonth(raw, 3)).toBe(month));
  it.each(["0", "13", "abc", "", "6.5", "-1", "1e1", undefined, ["6", "7"]])("%j dùng tháng mặc định", (raw) =>
    expect(parseMonth(raw, 3)).toBe(3),
  );
});

describe("resolveYear", () => {
  it("ưu tiên năm hiện tại", () => expect(resolveYear([2027, 2028], 2028)).toBe(2028));
  it("chưa tới năm đầu tiên thì lấy năm sắp tới", () => expect(resolveYear([2027, 2028], 2026)).toBe(2027));
  it("đã qua năm cuối thì lấy năm cuối", () => expect(resolveYear([2027, 2028], 2030)).toBe(2028));
  it("chưa có dữ liệu thì dùng năm hiện tại", () => expect(resolveYear([], 2026)).toBe(2026));
});
