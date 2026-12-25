import { expect, it } from "vitest";
import { parseMemberList } from "./schema";

it("đọc danh sách dán từ Excel, bỏ dòng tiêu đề và dòng trống", () => {
  const raw = "Họ tên\tDoanh nghiệp\tEmail\tĐiện thoại\nNguyễn An\tAn Phát, JSC\tAn@Example.org\t912345678\n\nTrần Bình\t\tbinh@example.org\t";
  expect(parseMemberList(raw)).toEqual({
    rows: [
      { name: "Nguyễn An", company: "An Phát, JSC", email: "an@example.org", phone: "0912345678" },
      { name: "Trần Bình", company: null, email: "binh@example.org", phone: null },
    ],
    errors: [],
  });
});

it("đọc CSV và chỉ rõ dòng sai", () => {
  const { rows, errors } = parseMemberList("An,a@b,\nBình,binh@example.org\n,x@example.org\nChi,BINH@example.org");
  expect(rows.map((r) => r.name)).toEqual(["Bình"]);
  expect(errors).toEqual(["Dòng 1: email chưa đúng: a@b", "Dòng 3: thiếu họ tên", "Dòng 4: trùng email: binh@example.org"]);
});
