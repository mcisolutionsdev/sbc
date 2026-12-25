"use client";

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import type { Media } from "@/generated/prisma/browser";
import { deleteMedia, listMedia } from "@/features/media/actions";
import { mediaUrl, SMALL_WIDTH, smallName } from "@/lib/media";
import { youtubeId } from "@/lib/youtube";
import { Dialog } from "./Dialog";
import { uploadFile } from "./upload";

type Props = { kind: "IMAGE" | "VIDEO"; onClose: () => void; onPick: (media: Media) => void; onYoutube?: (id: string) => void };

const ACCEPT = { IMAGE: "image/jpeg,image/png,image/webp,image/gif,image/avif", VIDEO: "video/mp4,video/webm" } as const;
const readableSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export function MediaDialog({ kind, onClose, onPick, onYoutube }: Props) {
  const isImage = kind === "IMAGE";
  const [items, setItems] = useState<Media[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let current = true;
    listMedia(kind, page)
      .then((r) => {
        if (!current) return;
        setItems((old) => (page === 1 ? r.items : [...(old ?? []), ...r.items]));
        setHasMore(r.hasMore);
        if (r.error) setError(r.error);
      })
      .catch(() => current && setError("Chưa tải được danh sách tệp. Đóng rồi mở lại để thử."));
    return () => {
      current = false;
    };
  }, [kind, page]);

  async function upload(file: File | undefined) {
    if (!file || progress !== null) return;
    setError("");
    setProgress(0);
    try {
      const media = await uploadFile(file, setProgress);
      if (media.kind === kind) onPick(media);
      else setError(isImage ? "Đây là video. Vui lòng dùng nút Video." : "Đây là ảnh. Vui lòng dùng nút Ảnh.");
    } catch (e) {
      setError((e as Error).message);
    }
    setProgress(null);
    if (input.current) input.current.value = "";
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    void upload(e.dataTransfer.files[0]);
  }

  function onYoutubeSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = youtubeId(String(new FormData(e.currentTarget).get("url")).trim());
    if (id) onYoutube?.(id);
    else setError("Link YouTube chưa đúng. Ví dụ: https://www.youtube.com/watch?v=…");
  }

  async function remove(media: Media) {
    setError("");
    const r = await deleteMedia(media.id).catch(() => ({ ok: false, error: "Chưa xoá được. Vui lòng thử lại." }));
    if (r.ok) setItems((old) => old?.filter((m) => m.id !== media.id) ?? null);
    else setError(r.error ?? "");
  }

  return (
    <Dialog title={isImage ? "Chọn ảnh" : "Thêm video"} onClose={onClose} wide>
      {onYoutube && (
        <form onSubmit={onYoutubeSubmit} className="inline-form">
          <div className="field">
            <label htmlFor="youtube-url">Dán link YouTube</label>
            <input id="youtube-url" name="url" type="text" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" autoFocus />
          </div>
          <button type="submit" className="btn btn-green">Chèn</button>
        </form>
      )}
      <div className={over ? "dropzone is-over" : "dropzone"} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
        {progress === null ? (
          <>
            <p>
              <b>Kéo thả {isImage ? "ảnh" : "video"} vào đây</b>
              {isImage ? "JPG, PNG, WebP, GIF, tối đa 25 MB. Ảnh được tự thu nhỏ." : "MP4 hoặc WebM, tối đa 300 MB. Video dài nên đăng YouTube để người xem tải nhanh hơn."}
            </p>
            <button type="button" className="btn btn-line" onClick={() => input.current?.click()}>Chọn từ máy</button>
          </>
        ) : (
          <p role="status">
            <b>{progress < 100 ? `Đang tải lên ${progress}%` : "Đang xử lý…"}</b>
            <progress value={progress} max={100} />
          </p>
        )}
        <input ref={input} type="file" accept={ACCEPT[kind]} hidden aria-label="Chọn tệp" onChange={(e) => void upload(e.target.files?.[0])} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <h3>Đã tải lên trước đây</h3>
      {items === null && !error && <p>Đang tải…</p>}
      {items?.length === 0 && <p className="hint">Chưa có {isImage ? "ảnh" : "video"} nào.</p>}
      <ul className="media-grid">
        {items?.map((m) => (
          <li key={m.id}>
            <button type="button" className="media-pick" onClick={() => onPick(m)} title={m.originalName}>
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ trong thư viện
                <img src={mediaUrl((m.width ?? 0) > SMALL_WIDTH ? smallName(m.fileName) : m.fileName)} alt={m.originalName} loading="lazy" />
              ) : (
                <video src={`${mediaUrl(m.fileName)}#t=0.1`} preload="metadata" muted />
              )}
            </button>
            <div>
              <small title={m.originalName}>{m.originalName}</small>
              <small>{readableSize(m.size)}</small>
            </div>
            <button type="button" className="text-button" onClick={() => void remove(m)} aria-label={`Xoá ${m.originalName}`}>Xoá</button>
          </li>
        ))}
      </ul>
      {hasMore && <button type="button" className="btn btn-line" onClick={() => setPage(page + 1)}>Xem thêm</button>}
    </Dialog>
  );
}
