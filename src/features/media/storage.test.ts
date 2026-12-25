import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { removeStored, serveFile, storeUpload, UploadError } from "./storage";

let dir = "";
beforeAll(async () => { dir = await mkdtemp(path.join(tmpdir(), "sbc-tep-")); });
afterAll(() => rm(dir, { recursive: true, force: true }));

const stream = (data: Buffer) => new Blob([new Uint8Array(data)]).stream();
const store = (data: Buffer, name: string) => storeUpload(stream(data), name, dir);
const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#07664f" } });

describe("ảnh", () => {
  it("thu nhỏ, xoay đúng hướng, bỏ vị trí chụp và tạo đủ ba bản", async () => {
    const photo = await picture(3000, 2000).withExif({ IFD0: { Copyright: "bi-mat" }, IFD3: { GPSLatitude: "21/1 0/1 0/1" } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const saved = await store(photo, "Ảnh họp mặt đầu năm.JPG");
    expect(saved).toMatchObject({ kind: "IMAGE", width: 1600, height: 2400 });
    expect(saved.fileName).toMatch(/^anh-hop-mat-dau-nam-[0-9a-f]{8}\.webp$/);
    const main = await sharp(path.join(dir, saved.fileName)).metadata();
    expect(main).toMatchObject({ format: "webp", width: 1600 });
    expect(main.exif).toBeUndefined();
    expect(await sharp(path.join(dir, saved.fileName.replace(".webp", "-800.webp"))).metadata()).toMatchObject({ width: 800 });
    expect(await sharp(path.join(dir, saved.fileName.replace(".webp", "-og.jpg"))).metadata()).toMatchObject({ width: 1200, height: 630, format: "jpeg" });
    await removeStored(saved.fileName, dir);
    expect(await readdir(dir)).toEqual([]);
  });

  it("không phóng to ảnh nhỏ, giữ ảnh động", async () => {
    expect(await store(await picture(300, 200).png().toBuffer(), "a.png")).toMatchObject({ width: 300, height: 200 });
    const frames = await sharp([await picture(40, 30).png().toBuffer(), await sharp({ create: { width: 40, height: 30, channels: 3, background: "#b8202f" } }).png().toBuffer()], { join: { animated: true } }).gif().toBuffer();
    const saved = await store(frames, "dong.gif");
    expect(saved).toMatchObject({ width: 40, height: 30 });
    expect((await sharp(path.join(dir, saved.fileName)).metadata()).pages).toBe(2);
  });
});

it.each([
  ["html đội lốt ảnh", Buffer.from("<html><script>alert(1)</script>"), "anh.jpg"],
  ["SVG", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>1</script></svg>'), "anh.svg"],
  ["tệp trống", Buffer.alloc(0), "anh.png"],
  ["ảnh hỏng", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)]), "anh.jpg"],
  ["MOV", Buffer.from("\0\0\0\x14ftypqt  \0\0\0\0", "latin1"), "phim.mov"],
  ["HEIC", Buffer.from("\0\0\0\x14ftypheic\0\0\0\0", "latin1"), "IMG_1.HEIC"],
])("từ chối %s và không để lại tệp thừa", async (_label, data, name) => {
  const before = await readdir(dir);
  await expect(store(data, name)).rejects.toBeInstanceOf(UploadError);
  expect(await readdir(dir)).toEqual(before);
});

describe("video", () => {
  const mp4 = Buffer.concat([Buffer.from("\0\0\0\x18ftypisom", "latin1"), Buffer.from("0123456789")]);

  it("lưu theo loại thật của tệp và phát được từng phần", async () => {
    const saved = await store(mp4, "phim.txt");
    expect(saved).toMatchObject({ kind: "VIDEO", size: 22 });
    expect(saved.fileName).toMatch(/\.mp4$/);
    const get = async (range: string | null) => {
      const r = await serveFile(saved.fileName, range, dir);
      return [r.status, r.headers.get("content-range"), r.status === 416 ? "" : (await r.text()).slice(-4)];
    };
    expect(await get(null)).toEqual([200, null, "6789"]);
    expect(await get("bytes=12-15")).toEqual([206, "bytes 12-15/22", "0123"]);
    expect(await get("bytes=18-")).toEqual([206, "bytes 18-21/22", "6789"]);
    expect(await get("bytes=-2")).toEqual([206, "bytes 20-21/22", "89"]);
    expect(await get("bytes=0-999")).toEqual([206, "bytes 0-21/22", "6789"]);
    expect(await get("bytes=99-")).toEqual([416, "bytes */22", ""]);
  });

  it("không đọc được tệp ngoài thư mục", async () => {
    await writeFile(path.join(dir, "bi-mat.env"), "x");
    for (const name of ["bi-mat.env", "../package.json", "..%2fa.webp", "khong-co.webp", ".tam-a.webp"]) expect((await serveFile(name, null, dir)).status).toBe(404);
  });
});
