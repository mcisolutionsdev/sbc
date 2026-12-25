import type { Media } from "@/generated/prisma/browser";

/** Dùng XMLHttpRequest vì fetch chưa báo được tiến độ gửi. */
export function uploadFile(file: File, onProgress: (percent: number) => void): Promise<Media> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/admin/tai-len");
    request.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
    request.responseType = "json";
    request.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    request.onload = () => {
      const body = request.response as { media?: Media; error?: string } | null;
      if (request.status === 200 && body?.media) resolve(body.media);
      else reject(new Error(body?.error ?? (request.status === 413 ? "Tệp vượt giới hạn của máy chủ." : "Chưa tải lên được. Vui lòng thử lại.")));
    };
    request.onerror = () => reject(new Error("Mất kết nối khi đang tải lên. Vui lòng thử lại."));
    request.send(file);
  });
}
