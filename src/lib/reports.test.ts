import { describe, expect, it } from "vitest";
import { buildReports } from "./reports";

const empty = { members: [], trades: [], needs: [], joins: [], posts: [], events: [] };

describe("buildReports", () => {
  it("luôn đủ 12 tháng, tháng chưa cập nhật hội viên là null chứ không phải 0", () => {
    const r = buildReports(empty);
    expect(r).toHaveLength(12);
    expect(r[0]).toMatchObject({ month: 1, amount: 0, deals: 0, members: null });
  });

  it("cộng theo đúng tháng", () => {
    const r = buildReports({
      members: [{ month: 6, members: 28 }],
      trades: [
        { day: "2027-06-01", value: 100 },
        { day: "2027-06-30", value: 25 },
        { day: "2027-07-01", value: 9 },
      ],
      needs: [{ day: "2027-06-09" }],
      joins: [{ day: "2027-06-10" }, { day: "2027-06-11" }],
      posts: [
        { day: "2027-06-02", hasVideo: true },
        { day: "2027-06-03", hasVideo: false },
      ],
      events: [
        { day: "2027-06-03", type: "MEETING", attendeeCount: 23, guestCount: 3 },
        { day: "2027-06-10", type: "WORKSHOP", attendeeCount: 15, guestCount: null },
        { day: "2027-06-17", type: "TRAINING", attendeeCount: null, guestCount: null },
      ],
    });
    expect(r[5]).toEqual({
      month: 6, amount: 125, deals: 2, needs: 1, members: 28, posts: 2, videos: 1,
      joined: 2, events: 2, attendance: 38, guests: 3, learning: 1,
    });
    expect(r[6]).toMatchObject({ amount: 9, deals: 1 });
  });
});
