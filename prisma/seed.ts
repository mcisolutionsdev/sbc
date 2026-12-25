import "dotenv/config";
import { getDb } from "../src/lib/db";
import { club, leaders, plans, targets } from "./data/club-2027";

// Chỉ thêm phần còn thiếu, không ghi đè số liệu đã sửa. Chạy lại bao nhiêu lần cũng được.
const db = getDb();
const { year } = club;

await db.clubYear.upsert({ where: { year }, create: club, update: {} });
await db.leader.createMany({ data: leaders.map((l, position) => ({ year, position, ...l })), skipDuplicates: true });
await db.monthPlan.createMany({
  data: plans.map(([topic, text], i) => ({ year, month: i + 1, topic, text })),
  skipDuplicates: true,
});
await db.target.createMany({
  data: targets.map(([label, unit, q1, q2, q3, q4, total, isPercent = false], position) => ({
    year, position, label, unit, q1, q2, q3, q4, total, isPercent,
  })),
  skipDuplicates: true,
});
await db.$disconnect();
console.log(`Đã có dữ liệu ban đầu của năm ${year}.`);
