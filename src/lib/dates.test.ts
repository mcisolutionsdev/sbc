import { describe, expect, it } from "vitest";
import { formatDate, fromVn, isValidDay, isoVn, monthGrid, monthRange, vnDate, vnTime } from "./dates";

describe("ngày giờ Việt Nam", () => {
  it("07:30 sáng ở Việt Nam là hôm trước hoặc cùng ngày theo UTC nhưng vẫn hiện đúng ngày", () => {
    const early = fromVn("2027-06-01", "06:15");
    expect(early.toISOString()).toBe("2027-05-31T23:15:00.000Z");
    expect(vnDate(early)).toBe("2027-06-01");
    expect(vnTime(early)).toBe("06:15");
  });

  it("qua nửa đêm Việt Nam thì đổi ngày", () => {
    expect(vnDate(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12-31");
    expect(vnDate(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
  });

  it("ghi kèm múi giờ +07:00", () => {
    expect(isoVn(fromVn("2027-06-03", "07:30"))).toBe("2027-06-03T07:30:00+07:00");
  });

  it("viết ngày kiểu Việt Nam", () => {
    expect(formatDate("2027-06-03")).toBe("03/06/2027");
  });

  it("khoảng một tháng tính theo giờ Việt Nam, tháng 12 sang năm sau", () => {
    expect(monthRange(2027, 12)).toEqual({
      gte: new Date("2027-11-30T17:00:00Z"),
      lt: new Date("2027-12-31T17:00:00Z"),
    });
  });

  it("lưới lịch bắt đầu từ thứ Hai và chia đủ tuần", () => {
    const june = monthGrid(2027, 6);
    expect(june.slice(0, 3)).toEqual([null, 1, 2]);
    expect(june.filter((d) => d !== null)).toHaveLength(30);
    expect(june.length % 7).toBe(0);
    expect(monthGrid(2027, 2)[0]).toBe(1);
    expect(monthGrid(2028, 2).filter((d) => d !== null)).toHaveLength(29);
  });

  it("nhận ra ngày không tồn tại", () => {
    expect(isValidDay("2027-02-28")).toBe(true);
    expect(isValidDay("2027-02-29")).toBe(false);
    expect(isValidDay("2027-2-1")).toBe(false);
    expect(isValidDay("")).toBe(false);
  });
});
