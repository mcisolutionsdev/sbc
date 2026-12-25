import { expect, it } from "vitest";
import { clubContact } from "./club-contact";

it("số điện thoại dễ đọc và bấm gọi được cả từ nước ngoài", () => {
  expect(clubContact({ CONTACT_NAME: " Nguyễn Văn An ", CONTACT_PHONE: "+84 912.345.678", CONTACT_EMAIL: "An@Example.org" })).toEqual({
    name: "Nguyễn Văn An",
    phone: { label: "0912 345 678", href: "tel:+84912345678" },
    email: "an@example.org",
  });
});

it("chưa điền tên thì không hiện; số hoặc email sai thì chỉ bỏ phần đó", () => {
  expect(clubContact({ CONTACT_PHONE: "0912345678" })).toBeNull();
  expect(clubContact({ CONTACT_NAME: "An", CONTACT_PHONE: "abc", CONTACT_EMAIL: "an@" })).toEqual({ name: "An", phone: null, email: null });
});
