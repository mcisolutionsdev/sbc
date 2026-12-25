import { randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";
import { isMediaName, shareName, SMALL_WIDTH, smallName } from "@/lib/media";
import { slugify } from "@/lib/slug";

// Bộ nhớ đệm của sharp giữ tệp ở trạng thái mở, trên Windows sẽ không xoá được.
sharp.cache(false);

const MB = 1024 * 1024;
export const LIMITS = { image: 25 * MB, video: 300 * MB } as const;
const MAX_WIDTH = 1600;
/** Ảnh nén rất nhỏ nhưng mở ra khổng lồ có thể làm hết bộ nhớ. */
const MAX_PIXELS = 80_000_000;

export const uploadDir = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "uploads");
const at = (dir: string, name: string) => path.join(/* turbopackIgnore: true */ dir, name);

/** Lỗi do tệp người dùng chọn, thông báo hiện thẳng cho họ. */
export class UploadError extends Error {}

export type StoredFile = { kind: "IMAGE" | "VIDEO"; fileName: string; size: number; width: number | null; height: number | null };

async function saveTemp(body: ReadableStream<Uint8Array>, dir: string) {
  await mkdir(dir, { recursive: true });
  const file = at(dir, `.tam-${randomBytes(12).toString("hex")}`);
  let size = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      size += chunk.length;
      done(size > LIMITS.video ? new UploadError(`Tệp quá lớn, tối đa ${LIMITS.video / MB} MB.`) : null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]), limit, createWriteStream(file, { flags: "wx" }));
  } catch (e) {
    await rm(file, { force: true });
    throw e;
  }
  return { file, size };
}

/** Nhận loại tệp theo nội dung bên trong, không tin tên tệp hay kiểu trình duyệt khai. */
async function detect(file: string): Promise<"image" | "mp4" | "webm"> {
  const handle = await open(file, "r");
  const head = Buffer.alloc(12);
  try {
    await handle.read(head, 0, 12, 0);
  } finally {
    await handle.close();
  }
  if (head.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return "webm";
  if (head.toString("latin1", 4, 8) === "ftyp") {
    const brand = head.toString("latin1", 8, 12);
    if (brand === "qt  ") throw new UploadError("Tệp MOV không xem được trên nhiều máy. Vui lòng đổi sang MP4 hoặc đăng lên YouTube.");
    if (/^(hei|hev|mif1|msf1)/.test(brand)) throw new UploadError("Ảnh HEIC chưa dùng được. Vui lòng đổi sang JPG hoặc PNG.");
    if (!/^avi[fs]/.test(brand)) return "mp4";
  }
  return "image";
}

async function saveImage(source: string, dir: string, base: string): Promise<StoredFile> {
  const fileName = `${base}.webp`;
  const targets = [fileName, smallName(fileName), shareName(fileName)].map((name) => at(dir, name));
  try {
    const { format, pages = 1 } = await sharp(source, { limitInputPixels: MAX_PIXELS }).metadata();
    if (!["jpeg", "png", "webp", "gif", "heif"].includes(format)) throw new UploadError("Chỉ nhận ảnh JPG, PNG, WebP, GIF hoặc AVIF.");
    const animated = pages > 1;
    // Xoay theo hướng chụp rồi bỏ thông tin kèm ảnh, trong đó có thể có vị trí chụp.
    const read = () => {
      const image = sharp(source, { animated, limitInputPixels: MAX_PIXELS });
      return animated ? image : image.rotate();
    };
    const main = await read().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 82 }).toFile(targets[0]!);
    if (main.width > SMALL_WIDTH) await read().resize({ width: SMALL_WIDTH }).webp({ quality: 78 }).toFile(targets[1]!);
    await sharp(source, { limitInputPixels: MAX_PIXELS }).rotate().resize(1200, 630, { fit: "cover", position: "attention" }).flatten({ background: "#fff" }).jpeg({ quality: 84 }).toFile(targets[2]!);
    return { kind: "IMAGE", fileName, size: main.size, width: main.width, height: main.pageHeight ?? main.height };
  } catch (e) {
    await Promise.all(targets.map((t) => rm(t, { force: true })));
    if (e instanceof UploadError) throw e;
    if (/unsupported image format|corrupt|premature|Input buffer|Input file|pixel limit|bad seek|heif/i.test(String(e)))
      throw new UploadError("Không đọc được tệp này. Vui lòng chọn ảnh JPG, PNG, WebP hoặc video MP4.");
    throw e;
  }
}

export async function storeUpload(body: ReadableStream<Uint8Array>, originalName: string, dir = uploadDir()): Promise<StoredFile> {
  const { file, size } = await saveTemp(body, dir);
  try {
    if (size === 0) throw new UploadError("Tệp trống.");
    const type = await detect(file);
    const base = `${slugify(originalName.replace(/\.[^.]*$/, "")).slice(0, 60).replace(/-+$/, "") || "tep"}-${randomBytes(4).toString("hex")}`;
    if (type === "image") {
      if (size > LIMITS.image) throw new UploadError(`Ảnh quá lớn, tối đa ${LIMITS.image / MB} MB.`);
      return await saveImage(file, dir, base);
    }
    const fileName = `${base}.${type}`;
    await rename(file, at(dir, fileName));
    return { kind: "VIDEO", fileName, size, width: null, height: null };
  } finally {
    await rm(file, { force: true });
  }
}

export const removeStored = (fileName: string, dir = uploadDir()) =>
  Promise.all([...new Set([fileName, smallName(fileName), shareName(fileName)])].filter(isMediaName).map((name) => rm(at(dir, name), { force: true })));

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", mp4: "video/mp4", webm: "video/webm" };

/** Có hỗ trợ tải từng phần (Range), vì Safari không phát video nếu thiếu. */
export async function serveFile(name: string, range: string | null, dir = uploadDir()): Promise<Response> {
  const notFound = () => new Response("Không tìm thấy", { status: 404 });
  if (!isMediaName(name)) return notFound();
  const file = at(dir, name);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return notFound();
  const headers: Record<string, string> = {
    "Content-Type": TYPES[name.split(".").pop()!]!,
    "Accept-Ranges": "bytes",
    // Tên tệp có phần ngẫu nhiên và không bao giờ bị ghi đè.
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  const body = (options?: { start: number; end: number }) => Readable.toWeb(createReadStream(file, options)) as ReadableStream<Uint8Array>;

  const match = range?.match(/^bytes=(\d{0,15})-(\d{0,15})$/);
  if (!match || (!match[1] && !match[2])) return new Response(body(), { headers: { ...headers, "Content-Length": String(info.size) } });
  const last = info.size - 1;
  const start = match[1] ? Number(match[1]) : Math.max(0, info.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), last) : last;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
  return new Response(body({ start, end }), {
    status: 206,
    headers: { ...headers, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${info.size}` },
  });
}
