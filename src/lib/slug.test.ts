import { describe, expect, it } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("bỏ dấu tiếng Việt, kể cả chữ đ", () => {
    expect(slugify("Đại Việt: Kết nối giao thương • Quý II/2027")).toBe("dai-viet-ket-noi-giao-thuong-quy-ii-2027");
  });
  it("không để thừa gạch nối", () => expect(slugify("  --Uy tín--  ")).toBe("uy-tin"));
});
