import { describe, expect, it } from "vitest";
import { parseSubmission } from "./schema";

const today = "2027-06-09";
const base = { name: " Nguyễn An ", company: "An Phát", email: " An@Example.org ", phone: "+84 912 345 678", consent: "on", note: "Tìm nhà cung cấp bao bì" };
const trade = { ...base, partner: "Bình Minh", dealRef: "dv-01", dealDate: "2027-06-08", dealValue: "125" };

describe("parseSubmission", () => {
  it("cắt khoảng trắng và chuẩn hoá liên hệ", () => {
    const r = parseSubmission("JOIN", base, today);
    expect(r).toEqual({
      ok: true,
      data: { kind: "JOIN", name: "Nguyễn An", company: "An Phát", email: "an@example.org", phone: "0912345678", note: "Tìm nhà cung cấp bao bì" },
    });
  });

  it("số điện thoại không bắt buộc, email thì có", () => {
    expect(parseSubmission("JOIN", { ...base, phone: "" }, today)).toMatchObject({ ok: true, data: { phone: null } });
    expect(parseSubmission("JOIN", { ...base, email: "" }, today).ok).toBe(false);
  });

  it("báo lỗi theo từng ô", () => {
    const r = parseSubmission("NEED", { name: "  ", email: "abc", phone: "12" }, today);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["company", "consent", "email", "name", "note", "phone"]);
  });

  it("giới hạn 600 ký tự cho nội dung", () => {
    expect(parseSubmission("NEED", { ...base, note: "a".repeat(600) }, today).ok).toBe(true);
    expect(parseSubmission("NEED", { ...base, note: "a".repeat(601) }, today).ok).toBe(false);
  });

  it("xuống dòng kiểu Windows tính là một ký tự, giống ô nhập trên trình duyệt", () => {
    const r = parseSubmission("NEED", { ...base, note: "a\r\n".repeat(300) + "b" }, today);
    expect(r.ok).toBe(false);
    expect(parseSubmission("NEED", { ...base, note: "a\r\n".repeat(299) + "b" }, today).ok).toBe(true);
  });

  it("giao dịch: viết hoa mã, giá trị là số nguyên dương", () => {
    const r = parseSubmission("TRADE", trade, today);
    expect(r).toMatchObject({ ok: true, data: { dealRef: "DV-01", dealValue: 125, dealDate: "2027-06-08", partner: "Bình Minh" } });
    for (const dealValue of ["0", "-5", "1.5", "abc", "", "1000001", "1e3"])
      expect(parseSubmission("TRADE", { ...trade, dealValue }, today).ok, dealValue).toBe(false);
  });

  it("giao dịch: ngày phải có thật và không ở tương lai", () => {
    expect(parseSubmission("TRADE", { ...trade, dealDate: today }, today).ok).toBe(true);
    for (const dealDate of ["2027-06-10", "2027-02-30", "", "09/06/2027"])
      expect(parseSubmission("TRADE", { ...trade, dealDate }, today).ok, dealDate).toBe(false);
  });

  it("đăng ký sự kiện cần mã sự kiện, không cần nội dung", () => {
    const rest = { ...base, note: undefined };
    expect(parseSubmission("SIGNUP", { ...rest, eventId: "7" }, today)).toMatchObject({ ok: true, data: { eventId: 7 } });
    expect(parseSubmission("SIGNUP", { ...rest, eventId: "x" }, today).ok).toBe(false);
  });

  it("bỏ qua giá trị không phải chữ, ví dụ file tải lên", () => {
    expect(parseSubmission("JOIN", { ...base, name: { size: 1 } }, today).ok).toBe(false);
  });
});
