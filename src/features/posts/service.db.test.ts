import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { testDb } from "@/test/db";
import { EMPTY_POST, parsePost, type PostFields } from "./schema";
import { postsUsing, savePost, workingFields, type SaveInput } from "./service";

const db = testDb();
const now = new Date("2027-03-01T03:00:00Z");
const later = new Date("2027-03-05T03:00:00Z");

const fields = (extra: Partial<PostFields> = {}) => {
  const r = parsePost({ ...EMPTY_POST, title: "Bài học từ cuộc hẹn 1-1", content: "<p>Ba câu hỏi giúp hai bên hiểu nhau.</p>", ...extra });
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.data;
};
async function save(input: Partial<SaveInput>, at = now) {
  const r = await savePost(db, { id: null, version: 0, intent: "draft", fields: fields(), publishAt: null, ...input }, at);
  if (!r.ok) throw new Error(r.error);
  return r.post;
}
const live = (at: Date) => db.post.count({ where: { publishedAt: { not: null, lte: at } } });

beforeEach(async () => {
  await db.post.deleteMany();
  await db.media.deleteMany();
});
afterAll(() => db.$disconnect());

describe("nháp và đăng", () => {
  it("nháp trống vẫn lưu được, không hiện trên web, địa chỉ theo tiêu đề", async () => {
    const empty = await save({ fields: fields({ title: "", content: "" }) });
    expect(empty.slug).toMatch(/^bai-viet-[0-9a-f]{6}$/);
    const named = await save({ id: empty.id, version: empty.version });
    expect(named).toMatchObject({ slug: "bai-hoc-tu-cuoc-hen-1-1", publishedAt: null });
    expect(await live(later)).toBe(0);
    expect((await save({})).slug).toBe("bai-hoc-tu-cuoc-hen-1-1-2");
  });

  it("đăng thì có tóm tắt tự lấy từ nội dung; thiếu nội dung thì không cho đăng", async () => {
    const post = await save({ intent: "publish" });
    expect(post).toMatchObject({ publishedAt: now, excerpt: "Ba câu hỏi giúp hai bên hiểu nhau.", hasVideo: false });
    const bad = await savePost(db, { id: null, version: 0, intent: "publish", publishAt: null, fields: fields({ title: "", content: "<p></p>", youtubeUrl: "https://vimeo.com/1" }) }, now);
    expect(bad).toMatchObject({ ok: false, errors: { title: expect.any(String), youtubeUrl: expect.any(String) } });
    expect(await db.post.count()).toBe(1);
  });

  it("hẹn giờ thì tới giờ mới hiện", async () => {
    await save({ intent: "publish", publishAt: later });
    expect(await live(now)).toBe(0);
    expect(await live(later)).toBe(1);
  });
});

describe("sửa bài đang trên web", () => {
  it("tự lưu không làm đổi trang web, bấm cập nhật mới đổi, ngày đăng và địa chỉ giữ nguyên", async () => {
    const post = await save({ intent: "publish" });
    const edited = fields({ title: "Tiêu đề mới", slug: "dia-chi-khac", content: "<p>Mới</p>" });
    const autosaved = await save({ id: post.id, version: post.version, fields: edited }, later);
    expect(autosaved).toMatchObject({ title: post.title, content: post.content, editedAt: now });
    expect(workingFields(autosaved)).toMatchObject({ title: "Tiêu đề mới", content: "<p>Mới</p>" });
    const updated = await save({ id: post.id, version: autosaved.version, intent: "publish", fields: edited }, later);
    expect(updated).toMatchObject({ title: "Tiêu đề mới", content: "<p>Mới</p>", slug: post.slug, publishedAt: now, editedAt: later, draft: null });
  });

  it("bỏ bản sửa thì trở lại nội dung đang trên web; gỡ bài thì thành nháp", async () => {
    const post = await save({ intent: "publish" });
    const edited = await save({ id: post.id, version: post.version, fields: fields({ title: "Sửa dở" }) });
    const back = await save({ id: post.id, version: edited.version, intent: "discard" });
    expect(workingFields(back).title).toBe(post.title);
    expect(await save({ id: post.id, version: back.version, intent: "unpublish" })).toMatchObject({ publishedAt: null });
  });

  it("hai người cùng sửa thì người lưu sau được báo, không ghi đè", async () => {
    const post = await save({});
    await save({ id: post.id, version: post.version, fields: fields({ title: "Người A" }) });
    const b = await savePost(db, { id: post.id, version: post.version, intent: "draft", fields: fields({ title: "Người B" }), publishAt: null }, now);
    expect(b).toMatchObject({ ok: false, error: expect.stringContaining("cửa sổ khác") });
    expect((await db.post.findUniqueOrThrow({ where: { id: post.id } })).title).toBe("Người A");
  });
});

it("nhận biết bài có video và tệp đang được dùng", async () => {
  const image = await db.media.create({ data: { kind: "IMAGE", fileName: "a-1.webp", originalName: "a", size: 1, width: 9, height: 9 } });
  const spare = await db.media.create({ data: { kind: "IMAGE", fileName: "b-1.webp", originalName: "b", size: 1 } });
  const film = await db.media.create({ data: { kind: "VIDEO", fileName: "c-1.mp4", originalName: "c", size: 1 } });
  const post = await save({ intent: "publish", fields: fields({ excerpt: "Video họp mặt", coverId: image.id, content: '<video src="/tep/c-1.mp4"></video>' }) });
  expect(post).toMatchObject({ coverId: image.id, hasVideo: true });
  expect(await postsUsing(db, image)).toHaveLength(1);
  expect(await postsUsing(db, film)).toHaveLength(1);
  expect(await postsUsing(db, spare)).toHaveLength(0);
  const edited = await save({ id: post.id, version: post.version, fields: fields({ coverId: spare.id }) });
  expect(await postsUsing(db, spare)).toHaveLength(1);
  await save({ id: post.id, version: edited.version, fields: fields({ content: '<img src="/tep/b-1.webp">', coverId: film.id }) });
  expect(await postsUsing(db, spare)).toHaveLength(1);
  expect(await postsUsing(db, film)).toHaveLength(1);
});
