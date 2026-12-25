/** Dùng được ở cả trình duyệt và máy chủ, nên không đọc tệp ở đây. */
export const MEDIA_PATH = "/tep/";
export const SMALL_WIDTH = 800;

const NAME = /^[a-z0-9][a-z0-9-]*\.(webp|jpg|mp4|webm)$/;
export const isMediaName = (name: string) => name.length <= 130 && NAME.test(name);

export const mediaUrl = (fileName: string) => MEDIA_PATH + fileName;

/** Tên tệp từ địa chỉ trên web, null nếu không phải tệp đã tải lên. */
export function mediaName(src: string | null | undefined): string | null {
  if (!src?.startsWith(MEDIA_PATH)) return null;
  const name = src.slice(MEDIA_PATH.length).replace(/#.*$/, "");
  return isMediaName(name) ? name : null;
}

/** Mỗi ảnh có thêm bản nhỏ cho điện thoại và bản 1200×630 cho Facebook, Zalo. */
export const smallName = (fileName: string) => fileName.replace(/\.webp$/, `-${SMALL_WIDTH}.webp`);
export const shareName = (fileName: string) => fileName.replace(/\.webp$/, "-og.jpg");

export const imageSrcSet = (fileName: string, width: number | null) =>
  width && width > SMALL_WIDTH ? `${mediaUrl(smallName(fileName))} ${SMALL_WIDTH}w, ${mediaUrl(fileName)} ${width}w` : undefined;
