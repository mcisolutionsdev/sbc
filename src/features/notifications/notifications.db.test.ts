import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { eventSchema } from "@/features/events/schema";
import { cancelEvent, createEvent, deleteEvent, recordAttendance, updateEvent } from "@/features/events/service";
import { runMailTick, BATCH, MAX_ATTEMPTS } from "@/features/mail/worker";
import type { OutgoingEmail } from "@/features/mail/transport";
import { importMembers, unsubscribe } from "@/features/members/service";
import { approveSubmission, rejectSubmission, reopenSubmission } from "@/features/submissions/review";
import { fromVn } from "@/lib/dates";
import { testDb } from "@/test/db";
import { retryFailed, scheduleForEvent } from "./service";

const db = testDb();
const siteUrl = "https://sbc.example";
const start = fromVn("2027-06-01", "08:00");
const HOUR = 3600_000;

const input = (extra: Record<string, string> = {}) =>
  eventSchema.parse({ title: "Kết nối giao thương", type: "TRADE", day: "2027-06-19", start: "08:00", end: "12:00", place: "Hà Nội", joinUrl: "https://meet.example/x", ...extra });

let sent: OutgoingEmail[] = [];
const tick = (now: Date, send = async (e: OutgoingEmail) => void sent.push(e)) => runMailTick(db, { now: () => now, siteUrl, send });
const signup = (eventId: number, email: string, status: "PENDING" | "REJECTED" = "PENDING") =>
  db.submission.create({ data: { kind: "SIGNUP", name: "x", company: "x", email, eventId, status, ipHash: "x", activeSignupKey: status === "PENDING" ? `${eventId}:${email}` : null } });

beforeEach(async () => {
  sent = [];
  await db.email.deleteMany();
  await db.notification.deleteMany();
  await db.member.deleteMany();
  await db.submission.deleteMany();
  await db.event.deleteMany();
  await importMembers(db, [
    { name: "An", company: null, email: "an@example.org", phone: null },
    { name: "Bình", company: null, email: "binh@example.org", phone: null },
    { name: "Chi", company: null, email: null, phone: "0912345678" },
  ]);
});
afterAll(() => db.$disconnect());

describe("báo sự kiện mới", () => {
  it("gửi đúng giờ hẹn, mỗi hội viên một email riêng, không lặp lại", async () => {
    const announceAt = new Date(start.getTime() + HOUR);
    const { event } = await createEvent(db, input(), { announceAt, reminders: [] }, start);
    await tick(start);
    expect(sent).toHaveLength(0);
    await tick(announceAt);
    await tick(new Date(announceAt.getTime() + HOUR));
    expect(sent.map((e) => e.toAddress)).toEqual(["an@example.org", "binh@example.org"]);
    expect(sent[0]!.subject).toBe("Sự kiện mới: Kết nối giao thương");
    expect(sent[0]!.html).toContain(`${siteUrl}/su-kien/${event.slug}`);
    expect(sent[0]!.html).not.toContain("meet.example");
    expect(sent[0]!.ics).toContain("DTSTART:20270619T010000Z");
    expect(sent[0]!.unsubscribeUrl).not.toBe(sent[1]!.unsubscribeUrl);
  });

  it("chủ câu lạc bộ nhận đúng một bản, không kèm link ngừng nhận tin của ai", async () => {
    const send = async (e: OutgoingEmail) => void sent.push(e);
    const options = { now: () => start, siteUrl, send };
    await createEvent(db, input(), { announceAt: start, reminders: [] }, start);
    await runMailTick(db, { ...options, ownerEmail: "chu@example.org" });
    expect(sent.map((e) => e.toAddress)).toEqual(["an@example.org", "binh@example.org", "chu@example.org"]);
    expect(sent[2]!.unsubscribeUrl).toBeNull();
    sent = [];
    await createEvent(db, input({ title: "Chủ cũng là hội viên" }), { announceAt: start, reminders: [] }, start);
    await runMailTick(db, { ...options, ownerEmail: "an@example.org" });
    expect(sent.map((e) => e.toAddress)).toEqual(["an@example.org", "binh@example.org"]);
  });

  it("hai tiến trình chạy cùng lúc vẫn chỉ gửi một lần", async () => {
    await createEvent(db, input(), { announceAt: start, reminders: [] }, start);
    await Promise.all([tick(start), tick(start), tick(start)]);
    await tick(start);
    expect(sent.map((e) => e.toAddress).sort()).toEqual(["an@example.org", "binh@example.org"]);
  });

  it("không gửi cho người đã ngừng nhận tin hoặc thôi sinh hoạt", async () => {
    const an = await db.member.findUniqueOrThrow({ where: { email: "an@example.org" } });
    expect(await unsubscribe(db, an.unsubToken)).toBe(true);
    expect(await unsubscribe(db, "sai")).toBe(false);
    await db.member.update({ where: { email: "binh@example.org" }, data: { active: false } });
    await createEvent(db, input(), { announceAt: start, reminders: [] }, start);
    await tick(start);
    expect(sent).toHaveLength(0);
  });
});

describe("nhắc lịch", () => {
  it("gửi cho người đã đăng ký kèm link phòng họp, bỏ người bị từ chối", async () => {
    const { event } = await createEvent(db, input(), { announceAt: null, reminders: [1440] }, start);
    await signup(event.id, "khach@example.org");
    await signup(event.id, "tu-choi@example.org", "REJECTED");
    await tick(fromVn("2027-06-18", "07:59"));
    expect(sent).toHaveLength(0);
    await tick(fromVn("2027-06-18", "08:00"));
    expect(sent.map((e) => e.toAddress)).toEqual(["khach@example.org"]);
    expect(sent[0]!.text).toContain("https://meet.example/x");
  });

  it("dời theo khi sự kiện đổi giờ, và báo thay đổi cho người đã đăng ký", async () => {
    const { event } = await createEvent(db, input(), { announceAt: null, reminders: [1440] }, start);
    await signup(event.id, "khach@example.org");
    const r = await updateEvent(db, event.id, input({ day: "2027-06-26", title: "Tên mới" }), { notify: true, now: start });
    expect(r.event.slug).toBe(event.slug);
    await tick(start);
    expect(sent.map((e) => e.subject)).toEqual(["Thay đổi lịch: Tên mới"]);
    expect(sent[0]!.text).toContain("Lịch cũ: 08:00, 19/06/2027, Hà Nội");
    await tick(fromVn("2027-06-18", "09:00"));
    expect(sent).toHaveLength(1);
    await tick(fromVn("2027-06-25", "08:00"));
    expect(sent[1]!.subject).toBe("Nhắc lịch: Tên mới");
  });

  it("máy chủ tắt tới khi sự kiện đã bắt đầu thì không gửi lời nhắc muộn", async () => {
    const { event } = await createEvent(db, input(), { announceAt: null, reminders: [120] }, start);
    await signup(event.id, "khach@example.org");
    await tick(fromVn("2027-06-19", "08:01"));
    expect(sent).toHaveLength(0);
    expect(await db.notification.findFirst()).toMatchObject({ status: "CANCELLED" });
  });

  it("bỏ qua lời nhắc đã quá giờ lúc tạo", async () => {
    const { event } = await createEvent(db, input(), { announceAt: null, reminders: [] }, start);
    expect(await scheduleForEvent(db, event, { announceAt: null, reminders: [1440, 120] }, fromVn("2027-06-19", "05:00"))).toEqual({ skippedReminders: 1 });
  });
});

describe("huỷ và xoá sự kiện", () => {
  it("huỷ thì ngừng mọi thông báo, kể cả email đang xếp hàng, và báo cho người đã đăng ký", async () => {
    const { event } = await createEvent(db, input(), { announceAt: start, reminders: [1440] }, start);
    await signup(event.id, "khach@example.org");
    await tick(start, async () => { throw Object.assign(new Error("mất mạng"), { code: "ECONNECTION" }); });
    expect(await cancelEvent(db, event.id, { notify: true, now: start })).toBe(true);
    expect(await cancelEvent(db, event.id, { notify: true, now: start })).toBe(false);
    await tick(fromVn("2027-06-18", "08:00"));
    expect(sent.map((e) => [e.toAddress, e.subject])).toEqual([["khach@example.org", "Huỷ sự kiện: Kết nối giao thương"]]);
    expect(sent[0]!.ics).toContain("STATUS:CANCELLED");
    expect(sent[0]!.html).not.toContain("meet.example");
    const announce = await db.notification.findFirstOrThrow({ where: { kind: "ANNOUNCE" } });
    expect(await retryFailed(db, announce.id, start)).toBe(0);
  });

  it("chỉ xoá được khi chưa có ai đăng ký", async () => {
    const { event: a } = await createEvent(db, input(), { announceAt: start, reminders: [] }, start);
    const { event: b } = await createEvent(db, input(), { announceAt: null, reminders: [] }, start);
    expect(b.slug).toBe(`${a.slug}-2`);
    await signup(a.id, "khach@example.org");
    expect(await deleteEvent(db, a.id)).toBe(false);
    expect(await deleteEvent(db, b.id)).toBe(true);
  });

  it("chỉ điểm danh khi sự kiện đã bắt đầu", async () => {
    const { event } = await createEvent(db, input(), { announceAt: null, reminders: [] }, start);
    const counts = { attendeeCount: 30, guestCount: 5 };
    expect(await recordAttendance(db, event.id, counts, start)).toBe(false);
    expect(await recordAttendance(db, event.id, counts, fromVn("2027-06-19", "12:00"))).toBe(true);
  });
});

describe("gửi lỗi", () => {
  const announce = () => createEvent(db, input(), { announceAt: start, reminders: [] }, start);
  const fail = (code: string, responseCode?: number) => async () => { throw Object.assign(new Error(code), { code, responseCode }); };

  it("sai mật khẩu mail thì dừng lượt, không tính lỗi cho người nhận, lát sau gửi lại", async () => {
    await announce();
    const r = await tick(start, fail("EAUTH", 535));
    expect(r).toMatchObject({ sent: 0, failed: 0, serverError: "EAUTH" });
    expect(await db.email.count({ where: { status: "PENDING", attempts: 0 } })).toBe(2);
    await tick(new Date(start.getTime() + 6 * 60_000));
    expect(sent).toHaveLength(2);
  });

  it("địa chỉ không tồn tại thì bỏ, không thử lại, người khác vẫn nhận", async () => {
    await announce();
    await tick(start, async (e) => {
      if (e.toAddress === "an@example.org") throw Object.assign(new Error("550"), { code: "EENVELOPE", responseCode: 550 });
      sent.push(e);
    });
    expect(sent.map((e) => e.toAddress)).toEqual(["binh@example.org"]);
    const failed = await db.email.findFirstOrThrow({ where: { toAddress: "an@example.org" } });
    expect(failed).toMatchObject({ status: "FAILED", attempts: 1 });
    expect(await retryFailed(db, failed.notificationId!, start)).toBe(1);
    await tick(start);
    expect(sent.map((e) => e.toAddress)).toEqual(["binh@example.org", "an@example.org"]);
    expect(await retryFailed(db, failed.notificationId!, start)).toBe(0);
  });

  it("lỗi tạm thời thì thử lại vài lần rồi thôi", async () => {
    await announce();
    let now = start;
    for (let i = 0; i < MAX_ATTEMPTS + 2; i++) {
      await tick(now, fail("EENVELOPE", 451));
      now = new Date(now.getTime() + 72 * HOUR);
    }
    const rows = await db.email.findMany();
    expect(rows.every((r) => r.status === "FAILED" && r.attempts <= MAX_ATTEMPTS)).toBe(true);
  });

  it("máy chủ tắt giữa chừng thì email được gửi lại", async () => {
    await announce();
    await tick(start, fail("ECONNECTION"));
    await db.email.updateMany({ data: { status: "SENDING", lockedAt: start } });
    await tick(new Date(start.getTime() + 11 * 60_000));
    expect(sent).toHaveLength(2);
  });

  it("danh sách dài được chia nhiều lượt", async () => {
    await importMembers(db, Array.from({ length: 30 }, (_, i) => ({ name: `M${i}`, company: null, email: `m${i}@example.org`, phone: null })));
    await announce();
    await tick(start);
    expect(sent).toHaveLength(BATCH);
    // Email xác nhận tới sau vẫn được gửi trước phần còn lại của đợt gửi hàng loạt.
    await db.email.create({ data: { toAddress: "moi@example.org", subject: "Đăng ký thành công", html: "x", text: "x", nextAttemptAt: start } });
    await tick(start);
    expect(sent[BATCH]!.toAddress).toBe("moi@example.org");
    expect(new Set(sent.map((e) => e.toAddress)).size).toBe(33);
  });
});

describe("duyệt hồ sơ", () => {
  const base = { name: "Lê Hoa", company: "Hoa Mai", email: "hoa@example.org", phone: "0912345678", ipHash: "x" };

  it("duyệt đơn gia nhập thì thành hội viên, không tạo trùng", async () => {
    const [a, b] = [await db.submission.create({ data: { ...base, kind: "JOIN" } }), await db.submission.create({ data: { ...base, kind: "JOIN" } })];
    expect((await approveSubmission(db, a.id, null)).ok).toBe(true);
    expect((await approveSubmission(db, a.id, null)).ok).toBe(false);
    expect((await approveSubmission(db, b.id, null)).ok).toBe(true);
    expect(await db.member.count({ where: { email: "hoa@example.org" } })).toBe(1);
    expect((await reopenSubmission(db, a.id)).ok).toBe(false);
  });

  const subjects = async () => (await db.email.findMany({ orderBy: { id: "asc" } })).map((e) => e.subject);

  it("đơn gia nhập: chào mừng người mới, báo người đang là hội viên, bấm hai lần chỉ gửi một", async () => {
    const join = (email: string | null) => db.submission.create({ data: { ...base, email, kind: "JOIN" } });
    const [first, current, noEmail] = [await join("hoa@example.org"), await join("an@example.org"), await join(null)];
    for (const s of [first, first, current, noEmail]) await approveSubmission(db, s.id, null);
    expect(await subjects()).toEqual(["Chào mừng anh chị gia nhập SBC Đại Việt", "Anh chị đã là hội viên SBC Đại Việt"]);
    await tick(new Date());
    expect(sent).toHaveLength(0);
    await tick(new Date(Date.now() + HOUR));
    expect(sent.map((e) => e.toAddress)).toEqual(["hoa@example.org", "an@example.org"]);
  });

  it("nhu cầu, giao dịch và đơn bị từ chối đều có email kết quả", async () => {
    const need = await db.submission.create({ data: { ...base, kind: "NEED" } });
    const trade = await db.submission.create({ data: { ...base, kind: "TRADE", dealRef: "DV-02", dealValue: 1, dealDate: new Date("2027-05-01") } });
    const join = await db.submission.create({ data: { ...base, kind: "JOIN" } });
    await approveSubmission(db, need.id, null);
    await approveSubmission(db, trade.id, "Hoá đơn 02");
    await rejectSubmission(db, join.id);
    expect(await subjects()).toEqual(["Nhu cầu giao thương của anh chị đã được duyệt", "Giao dịch của anh chị đã được ghi nhận", "Kết quả đơn gia nhập SBC Đại Việt"]);
  });

  it("bấm nhầm rồi chuyển về chờ duyệt thì chỉ gửi kết quả sau cùng", async () => {
    const need = await db.submission.create({ data: { ...base, kind: "NEED" } });
    await rejectSubmission(db, need.id);
    await reopenSubmission(db, need.id);
    expect(await subjects()).toEqual([]);
    await approveSubmission(db, need.id, null);
    expect(await subjects()).toEqual(["Nhu cầu giao thương của anh chị đã được duyệt"]);
  });

  it("đăng ký sự kiện: báo kết quả, trừ khi sự kiện đã qua hoặc đã huỷ", async () => {
    const { event } = await createEvent(db, input(), { announceAt: null, reminders: [] }, start);
    const [a, b, c] = [await signup(event.id, "a@example.org"), await signup(event.id, "b@example.org"), await signup(event.id, "c@example.org")];
    await approveSubmission(db, a.id, null);
    await rejectSubmission(db, b.id);
    await cancelEvent(db, event.id, { notify: false, now: start });
    await approveSubmission(db, c.id, null);
    await db.event.update({ where: { id: event.id }, data: { cancelledAt: null, startsAt: new Date(Date.now() - HOUR) } });
    await rejectSubmission(db, (await signup(event.id, "d@example.org")).id);
    expect(await subjects()).toEqual(["Đăng ký tham dự đã được duyệt: Kết nối giao thương", "Kết quả đăng ký tham dự: Kết nối giao thương"]);
  });

  it("người từng nghỉ gia nhập lại thì được chào mừng", async () => {
    await db.member.update({ where: { email: "an@example.org" }, data: { active: false } });
    const s = await db.submission.create({ data: { ...base, email: "an@example.org", kind: "JOIN" } });
    expect((await approveSubmission(db, s.id, null)).ok).toBe(true);
    expect(await db.email.count({ where: { toAddress: "an@example.org" } })).toBe(1);
  });

  it("giao dịch cần căn cứ đối soát và không được trùng mã", async () => {
    const trade = { ...base, kind: "TRADE" as const, dealRef: "DV-01", dealValue: 100, dealDate: new Date("2027-05-01") };
    const [a, b] = [await db.submission.create({ data: trade }), await db.submission.create({ data: trade })];
    expect(await approveSubmission(db, a.id, null)).toMatchObject({ ok: false, field: "proof" });
    expect((await approveSubmission(db, a.id, "Hoá đơn 01")).ok).toBe(true);
    expect(await approveSubmission(db, b.id, "Hoá đơn 01")).toMatchObject({ ok: false, error: expect.stringContaining("DV-01") });
    expect((await reopenSubmission(db, a.id)).ok).toBe(true);
    expect((await approveSubmission(db, b.id, "Hoá đơn 01")).ok).toBe(true);
  });

  it("từ chối thì đăng ký lại được, và không mở lại được khi đã có đăng ký mới", async () => {
    const { event } = await createEvent(db, input(), { announceAt: null, reminders: [] }, start);
    const first = await signup(event.id, "hoa@example.org");
    expect((await rejectSubmission(db, first.id)).ok).toBe(true);
    await signup(event.id, "hoa@example.org");
    expect((await reopenSubmission(db, first.id)).ok).toBe(false);
  });
});
