import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { testDb } from "@/test/db";
import { endSession, findSession, login, MAX_FAILURES, saveAdmin, SESSION_MS } from "./service";

const db = testDb();
const now = new Date("2027-01-05T03:00:00Z");
const good = { email: "admin@example.org", password: "mat-khau-thu-nghiem", ipHash: "a".repeat(64), now };
const bad = { ...good, password: "sai" };

beforeEach(async () => {
  await db.loginFailure.deleteMany();
  await db.adminUser.deleteMany();
  await saveAdmin(db, { email: good.email, name: "Admin", password: good.password });
});
afterAll(() => db.$disconnect());

describe("đăng nhập", () => {
  it("đúng mật khẩu thì có phiên, đăng xuất thì hết", async () => {
    const r = await login(db, { ...good, email: " ADMIN@example.org " });
    if (!r.ok) throw new Error(r.error);
    expect(await findSession(db, r.token, now)).toMatchObject({ email: good.email });
    expect(await findSession(db, r.token, new Date(now.getTime() + SESSION_MS))).toBeNull();
    await endSession(db, r.token);
    expect(await findSession(db, r.token, now)).toBeNull();
  });

  it("không lưu mật khẩu hay mã phiên dạng đọc được", async () => {
    const r = await login(db, good);
    if (!r.ok) throw new Error(r.error);
    const dump = JSON.stringify([await db.adminUser.findMany(), await db.adminSession.findMany()]);
    expect(dump).not.toContain(good.password);
    expect(dump).not.toContain(r.token);
  });

  it("sai mật khẩu và email không tồn tại báo giống nhau", async () => {
    const a = await login(db, bad);
    const b = await login(db, { ...bad, email: "khong-co@example.org" });
    expect(a).toEqual(b);
    expect(a.ok).toBe(false);
  });

  it("sai quá số lần thì khoá kể cả khi nhập đúng, hết 15 phút thì mở lại", async () => {
    for (let i = 0; i < MAX_FAILURES.pair; i++) await login(db, bad);
    expect(await login(db, good)).toMatchObject({ ok: false, error: expect.stringContaining("15 phút") });
    expect((await login(db, { ...good, ipHash: "b".repeat(64) })).ok).toBe(true);
    expect((await login(db, { ...good, now: new Date(now.getTime() + 16 * 60 * 1000) })).ok).toBe(true);
  }, 20_000);

  it("đổi mật khẩu thì các phiên cũ mất hiệu lực", async () => {
    const r = await login(db, good);
    if (!r.ok) throw new Error(r.error);
    await saveAdmin(db, { email: good.email, name: "Admin", password: "mat-khau-moi-hoan-toan" });
    expect(await findSession(db, r.token, now)).toBeNull();
    expect((await login(db, good)).ok).toBe(false);
  });
});
