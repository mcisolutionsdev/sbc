import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { fromVn } from "@/lib/dates";
import { testDb } from "@/test/db";
import { parseSubmission, type Kind } from "./schema";
import { createSubmission, RATE_LIMIT } from "./service";

const db = testDb();
const now = fromVn("2027-06-09", "10:00");
const ctx = { ipHash: "a".repeat(64), now };

function input(kind: Kind, extra: Record<string, unknown> = {}) {
  const r = parseSubmission(
    kind,
    { name: "Nguyễn An", company: "An Phát", email: "an@example.org", phone: "0912 345 678", consent: "on", note: "Tìm nhà cung cấp 🏭", ...extra },
    "2027-06-09",
  );
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.data;
}

const event = (slug: string, day: string, attendeeCount: number | null = null) =>
  db.event.create({
    data: { slug, title: slug, type: "MEETING", startsAt: fromVn(day, "07:30"), endsAt: fromVn(day, "09:00"), place: "Hà Nội", attendeeCount },
  });

beforeEach(async () => {
  await db.submission.deleteMany();
  await db.event.deleteMany();
});
afterAll(() => db.$disconnect());

describe("createSubmission", () => {
  it("lưu đơn gia nhập ở trạng thái chờ duyệt, giữ nguyên tiếng Việt", async () => {
    expect(await createSubmission(db, input("JOIN"), ctx)).toEqual({ ok: true });
    expect(await db.submission.findFirstOrThrow()).toMatchObject({
      kind: "JOIN", status: "PENDING", name: "Nguyễn An", email: "an@example.org", phone: "0912345678", note: "Tìm nhà cung cấp 🏭", activeSignupKey: null,
    });
  });

  it("lưu giao dịch đúng ngày, không lệch múi giờ", async () => {
    await createSubmission(db, input("TRADE", { partner: "Bình Minh", dealRef: "dv-01", dealDate: "2027-06-01", dealValue: "125" }), ctx);
    const row = await db.submission.findFirstOrThrow();
    expect(row).toMatchObject({ dealRef: "DV-01", dealValue: 125, partner: "Bình Minh", approvedDealRef: null });
    expect(row.dealDate?.toISOString()).toBe("2027-06-01T00:00:00.000Z");
  });

  it("hai bên cùng khai một giao dịch thì nhận cả hai để đối soát", async () => {
    const t = { partner: "Bình Minh", dealRef: "DV-01", dealDate: "2027-06-01", dealValue: "125" };
    expect((await createSubmission(db, input("TRADE", t), ctx)).ok).toBe(true);
    expect((await createSubmission(db, input("TRADE", { ...t, email: "b@example.org" }), ctx)).ok).toBe(true);
  });

  it("một liên hệ chỉ đăng ký một lần cho mỗi sự kiện, dù viết hoa thường khác nhau", async () => {
    const [a, b] = [await event("a", "2027-06-20"), await event("b", "2027-06-21")];
    expect((await createSubmission(db, input("SIGNUP", { eventId: String(a.id) }), ctx)).ok).toBe(true);
    const again = await createSubmission(db, input("SIGNUP", { eventId: String(a.id), email: "AN@example.org" }), ctx);
    expect(again).toMatchObject({ ok: false, field: "email" });
    expect((await createSubmission(db, input("SIGNUP", { eventId: String(b.id) }), ctx)).ok).toBe(true);
    expect(await db.submission.count()).toBe(2);
  });

  it("gửi cùng lúc nhiều lần chỉ lưu một", async () => {
    const e = await event("a", "2027-06-20");
    const results = await Promise.all(Array.from({ length: 6 }, () => createSubmission(db, input("SIGNUP", { eventId: String(e.id) }), ctx)));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await db.submission.count()).toBe(1);
  });

  it("đăng ký lại được sau khi bị từ chối", async () => {
    const e = await event("a", "2027-06-20");
    await createSubmission(db, input("SIGNUP", { eventId: String(e.id) }), ctx);
    await db.submission.updateMany({ data: { status: "REJECTED", activeSignupKey: null } });
    expect((await createSubmission(db, input("SIGNUP", { eventId: String(e.id) }), ctx)).ok).toBe(true);
  });

  it("đóng đăng ký khi sự kiện đã bắt đầu, đã điểm danh, đã huỷ hoặc không tồn tại", async () => {
    const started = await event("a", "2027-06-09");
    const counted = await event("b", "2027-06-20", 20);
    const cancelled = await event("c", "2027-06-21");
    await db.event.update({ where: { id: cancelled.id }, data: { cancelledAt: now } });
    for (const id of [started.id, counted.id, cancelled.id, 999999])
      expect((await createSubmission(db, input("SIGNUP", { eventId: String(id) }), ctx)).ok).toBe(false);
    expect(await db.submission.count()).toBe(0);
  });

  it("chặn khi một địa chỉ gửi quá nhiều, địa chỉ khác và lúc sau vẫn gửi được", async () => {
    await db.submission.createMany({
      data: Array.from({ length: RATE_LIMIT.max }, () => ({
        kind: "NEED" as const, name: "x", company: "x", ipHash: ctx.ipHash, createdAt: now,
      })),
    });
    expect((await createSubmission(db, input("NEED"), ctx)).ok).toBe(false);
    expect((await createSubmission(db, input("NEED"), { ...ctx, ipHash: "b".repeat(64) })).ok).toBe(true);
    const later = new Date(now.getTime() + RATE_LIMIT.windowMs + 1000);
    expect((await createSubmission(db, input("NEED"), { ...ctx, now: later })).ok).toBe(true);
  });
});

it("MySQL không cho hai giao dịch đã duyệt trùng mã", async () => {
  const row = { kind: "TRADE" as const, status: "APPROVED" as const, name: "x", company: "x", ipHash: "x", approvedDealRef: "DV-01" };
  await db.submission.create({ data: row });
  await expect(db.submission.create({ data: row })).rejects.toMatchObject({ code: "P2002" });
});
