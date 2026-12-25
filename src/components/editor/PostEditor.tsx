"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Tag } from "@/components/ui";
import type { Media } from "@/generated/prisma/browser";
import { savePostAction, type SavedPost } from "@/features/posts/actions";
import type { PostFields } from "@/features/posts/schema";
import { formatDate, vnDate, vnTime } from "@/lib/dates";
import type { FieldErrors } from "@/lib/form";
import { mediaName, mediaUrl } from "@/lib/media";
import { slugify } from "@/lib/slug";
import { youtubeId } from "@/lib/youtube";
import { extensions } from "./extensions";
import { insertMedia, insertYoutube } from "./insert";
import { MediaDialog } from "./MediaDialog";
import { Toolbar } from "./Toolbar";
import { uploadFile } from "./upload";

const AUTOSAVE_MS = 2500;
const RETRY_MS = 15_000;

type Cover = Pick<Media, "id" | "fileName" | "width" | "height">;
type Props = { post: SavedPost | null; fields: PostFields; cover: Cover | null; siteHost: string };
type Meta = Omit<PostFields, "content" | "coverId">;
type Status = { kind: "saved" | "dirty" | "saving" | "error"; text: string };

const isLive = (publishedAt: string | null) => publishedAt !== null && new Date(publishedAt) <= new Date();
const localInput = (iso: string) => `${vnDate(new Date(iso))}T${vnTime(new Date(iso))}`;

function Field({ id, label, hint, error, count, max, children }: { id: string; label: string; hint?: string; error?: string; count?: number; max?: number; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {(hint || max) && (
        <small className="between">
          <span>{hint}</span>
          {max && <span className={count! > max ? "over" : undefined}>{count}/{max}</span>}
        </small>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

/** Bỏ ảnh lấy từ web khác khi dán, vì ảnh đó có thể mất bất cứ lúc nào. */
function withoutRemoteImages(html: string): { html: string; removed: number } {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const remote = [...doc.querySelectorAll("img")].filter((img) => !mediaName(img.getAttribute("src")));
  remote.forEach((img) => img.remove());
  return { html: remote.length > 0 ? doc.body.innerHTML : html, removed: remote.length };
}

export function PostEditor({ post: initial, fields, cover: initialCover, siteHost }: Props) {
  const [post, setPost] = useState(initial);
  const [meta, setMeta] = useState<Meta>(fields);
  const [cover, setCover] = useState<Cover | null>(initialCover);
  const [publishAt, setPublishAt] = useState(initial?.publishedAt && !isLive(initial.publishedAt) ? localInput(initial.publishedAt) : "");
  const [scheduling, setScheduling] = useState(publishAt !== "");
  const [status, setStatus] = useState<Status>({ kind: "saved", text: initial ? "Đã lưu" : "Bài mới" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState<"image" | "video" | "cover" | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial && fields.slug && fields.slug !== slugify(fields.title)));

  // Bản mới nhất cho các hàm chạy sau, vì tự lưu diễn ra ngoài lượt dựng giao diện.
  const latest = useRef({ meta: fields as Meta, coverId: fields.coverId, id: initial?.id ?? null, version: initial?.version ?? 0 });
  const changes = useRef(0);
  const savedChanges = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const editorRef = useRef<Editor | null>(null);
  const autosave = useRef<() => void>(() => {});

  const touch = useCallback(() => {
    changes.current++;
    setStatus({ kind: "dirty", text: "Chưa lưu" });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => autosave.current(), AUTOSAVE_MS);
  }, []);

  const addFiles = useCallback(async (files: File[], at?: number) => {
    for (const file of files) {
      setNotice(`Đang tải lên ${file.name}…`);
      try {
        const media = await uploadFile(file, (p) => setNotice(`Đang tải lên ${file.name}: ${p}%`));
        const editor = editorRef.current;
        if (!editor) return;
        insertMedia(editor, media, at === undefined ? undefined : Math.min(at, editor.state.doc.content.size));
        setNotice("");
      } catch (e) {
        setNotice(`${file.name}: ${(e as Error).message}`);
      }
    }
  }, []);

  const editor = useEditor({
    extensions,
    content: fields.content,
    immediatelyRender: false,
    onCreate: ({ editor: e }) => { editorRef.current = e; },
    onUpdate: touch,
    editorProps: {
      attributes: { class: "prose editor-content", "aria-label": "Nội dung bài viết", role: "textbox", "aria-multiline": "true" },
      transformPastedHTML(html) {
        const cleaned = withoutRemoteImages(html);
        if (cleaned.removed > 0) setNotice(`Đã bỏ ${cleaned.removed} ảnh lấy từ nơi khác. Vui lòng lưu ảnh về máy rồi tải lên bằng nút Ảnh.`);
        return cleaned.html;
      },
      handlePaste(_view, event) {
        const files = [...(event.clipboardData?.files ?? [])];
        // Word và Excel gửi kèm cả ảnh chụp của đoạn chữ, khi đó ưu tiên chữ.
        if (files.length === 0 || event.clipboardData?.getData("text/html")) return false;
        void addFiles(files);
        return true;
      },
      handleDrop(view, event, _slice, moved) {
        const files = [...(event.dataTransfer?.files ?? [])];
        if (moved || files.length === 0) return false;
        event.preventDefault();
        void addFiles(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
    },
  });

  const save = useCallback((intent: "draft" | "publish" | "unpublish" | "discard", at = "") => {
    clearTimeout(timer.current);
    const job = queue.current.then(async () => {
      const current = editorRef.current;
      if (!current) return null;
      const { id, version, meta: m, coverId } = latest.current;
      const seen = changes.current;
      setStatus({ kind: "saving", text: "Đang lưu…" });
      const result = await savePostAction({
        id, version, intent, publishAt: at,
        fields: { title: m.title, slug: m.slug, excerpt: m.excerpt, youtubeUrl: m.youtubeUrl, seoTitle: m.seoTitle, seoDescription: m.seoDescription, coverId, content: current.isEmpty ? "" : current.getHTML() },
      }).catch(() => null);
      if (!result?.ok) {
        setErrors(result?.errors ?? {});
        setStatus({ kind: "error", text: result?.error ?? "Mất kết nối, chưa lưu được. Sẽ tự thử lại." });
        if (!result) timer.current = setTimeout(() => autosave.current(), RETRY_MS);
        return null;
      }
      latest.current.id = result.post.id;
      latest.current.version = result.post.version;
      savedChanges.current = Math.max(savedChanges.current, seen);
      if (id === null) window.history.replaceState(null, "", `/admin/bai-viet/${result.post.id}`);
      setPost(result.post);
      setErrors({});
      const pendingEdits = changes.current > seen;
      setStatus(pendingEdits ? { kind: "dirty", text: "Chưa lưu" } : { kind: "saved", text: `Đã lưu lúc ${vnTime(new Date())}` });
      return result.post;
    });
    queue.current = job.catch(() => null);
    return job;
  }, []);

  useEffect(() => {
    autosave.current = () => {
      if (changes.current > savedChanges.current) void save("draft");
    };
    const warn = (e: BeforeUnloadEvent) => {
      if (changes.current > savedChanges.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(timer.current);
      // Rời trang bằng menu bên trái: lưu nốt phần vừa gõ.
      autosave.current();
    };
  }, [save]);

  function change(patch: Partial<Meta>) {
    const next = { ...latest.current.meta, ...patch };
    latest.current.meta = next;
    setMeta(next);
    touch();
  }
  function changeCover(media: Cover | null) {
    latest.current.coverId = media?.id ?? null;
    setCover(media);
    touch();
  }

  async function publish(at: string) {
    const saved = await save("publish", at);
    if (saved) setNotice(isLive(saved.publishedAt) ? "Bài đã lên web." : "Đã hẹn giờ đăng.");
  }
  async function discard() {
    const saved = await save("discard");
    if (!saved) return;
    // Nạp lại cả trang để khung soạn thảo nhận nội dung đang trên web.
    savedChanges.current = changes.current;
    window.location.reload();
  }
  async function preview() {
    // Mở tab trước khi chờ lưu, nếu không trình duyệt sẽ chặn cửa sổ mới.
    const tab = window.open("about:blank", "_blank");
    const saved = changes.current > savedChanges.current || !latest.current.id ? await save("draft") : post;
    if (tab && saved) tab.location.href = `/admin/bai-viet/${saved.id}/xem-truoc`;
    else tab?.close();
  }

  const words = useEditorState({ editor, selector: ({ editor: e }) => e?.storage.characterCount.words() ?? 0 });
  const missingAlt = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      let count = 0;
      e?.state.doc.descendants((n) => {
        if (n.type.name === "figure" && !(n.attrs.alt as string).trim()) count++;
      });
      return count;
    },
  });

  const live = isLive(post?.publishedAt ?? null);
  const scheduled = Boolean(post?.publishedAt) && !live;
  const slug = live ? post!.slug : slugify(meta.slug || meta.title) || "bai-viet";
  const seoTitle = meta.seoTitle || meta.title || "Tiêu đề bài viết";
  const seoDescription = meta.seoDescription || meta.excerpt || "Tóm tắt bài viết sẽ hiện ở đây.";
  const checks: [boolean, string][] = [
    [seoTitle.length >= 20 && seoTitle.length <= 65 && Boolean(meta.title), "Tiêu đề dài 20 đến 65 ký tự"],
    [(meta.seoDescription || meta.excerpt).length >= 70 && (meta.seoDescription || meta.excerpt).length <= 160, "Mô tả dài 70 đến 160 ký tự"],
    [cover !== null, "Có ảnh bìa"],
    [(missingAlt ?? 0) === 0, missingAlt ? `${missingAlt} ảnh chưa có mô tả` : "Ảnh trong bài đều có mô tả"],
    [(words ?? 0) >= 300, "Nội dung từ 300 chữ"],
  ];
  const mainVideo = meta.youtubeUrl ? youtubeId(meta.youtubeUrl) : null;

  return (
    <div className="post-editor">
      <div className="editor-bar">
        <Link href="/admin/bai-viet" className="back">← Bài viết</Link>
        <Tag tone={live ? "green" : "amber"}>{live ? "Đang trên web" : scheduled ? "Đã hẹn giờ" : "Bản nháp"}</Tag>
        <span className={`save-status is-${status.kind}`} role="status">{status.text}</span>
        <div className="row">
          <button type="button" className="btn btn-line" onClick={() => void preview()}>Xem trước</button>
          {scheduling ? (
            <button type="button" className="btn btn-green" disabled={!publishAt || status.kind === "saving"} onClick={() => void publish(publishAt)}>Hẹn giờ đăng</button>
          ) : (
            <button type="button" className="btn btn-green" disabled={status.kind === "saving"} onClick={() => void publish("")}>{live ? "Cập nhật lên web" : "Đăng ngay"}</button>
          )}
        </div>
        {notice && (
          <p className="notice between" role="status">
            <span>{notice}</span>
            <button type="button" className="text-button" onClick={() => setNotice("")}>Đóng</button>
          </p>
        )}
      </div>

      {post?.publishedAt && post.hasDraft && (
        <p className="notice between">
          <span>Đang có phần sửa chưa đưa lên web. Người xem vẫn thấy bản cũ tới khi bấm “{live ? "Cập nhật lên web" : "Hẹn giờ đăng"}”.</span>
          <button type="button" className="text-button" onClick={() => void discard()}>Bỏ phần sửa</button>
        </p>
      )}

      <div className="editor-layout">
        <div className="editor-main panel">
          <textarea
            className="title-input"
            aria-label="Tiêu đề bài viết"
            placeholder="Tiêu đề bài viết"
            value={meta.title}
            maxLength={200}
            rows={1}
            aria-invalid={errors.title ? true : undefined}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); editor?.commands.focus("start"); } }}
            onChange={(e) => change({ title: e.target.value.replace(/\n/g, " "), ...(!slugTouched && !live && { slug: "" }) })}
          />
          {errors.title && <p className="field-error">{errors.title}</p>}
          {editor && <Toolbar editor={editor} onImage={() => setDialog("image")} onVideo={() => setDialog("video")} />}
          <EditorContent editor={editor} />
          {errors.content && <p className="field-error">{errors.content}</p>}
          <small className="word-count">{words ?? 0} chữ</small>
        </div>

        <div className="editor-side">
          <section className="panel">
            <h2>Đăng bài</h2>
            {live && <p>Đăng lúc {vnTime(new Date(post!.publishedAt!))}, {formatDate(vnDate(new Date(post!.publishedAt!)))}. <Link href={`/truyen-thong/${post!.slug}`} target="_blank">Xem trên web</Link></p>}
            {!live && (
              <label className="check">
                <input type="checkbox" checked={scheduling} onChange={(e) => setScheduling(e.target.checked)} />
                <span>Hẹn giờ đăng</span>
              </label>
            )}
            {!live && scheduling && (
              <Field id="p-at" label="Đăng lúc (giờ Việt Nam)" error={errors.publishAt}>
                <input id="p-at" type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
              </Field>
            )}
            {post?.publishedAt && (
              <button type="button" className="btn btn-line" onClick={() => void save("unpublish")}>{live ? "Gỡ khỏi web" : "Bỏ hẹn giờ"}</button>
            )}
          </section>

          <section className="panel">
            <h2>Ảnh bìa</h2>
            {cover ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- xem nhanh ảnh bìa */}
                <img className="cover-preview" src={mediaUrl(cover.fileName)} alt="Ảnh bìa đang chọn" />
                <div className="row">
                  <button type="button" className="btn btn-line" onClick={() => setDialog("cover")}>Đổi ảnh</button>
                  <button type="button" className="text-button" onClick={() => changeCover(null)}>Bỏ ảnh</button>
                </div>
              </>
            ) : (
              <button type="button" className="cover-empty" onClick={() => setDialog("cover")}>
                <Icon name="plus" /> Chọn ảnh bìa
                <small>Hiện ở đầu bài, danh sách bài và khi chia sẻ Facebook, Zalo.</small>
              </button>
            )}
          </section>

          <section className="panel">
            <h2>Tóm tắt và video</h2>
            <Field id="p-excerpt" label="Tóm tắt" hint="Để trống thì tự lấy từ các đoạn đầu bài." count={meta.excerpt.length} max={300} error={errors.excerpt}>
              <textarea id="p-excerpt" rows={4} maxLength={300} value={meta.excerpt} onChange={(e) => change({ excerpt: e.target.value })} />
            </Field>
            <Field id="p-youtube" label="Video YouTube ở đầu bài" hint="Không bắt buộc." error={errors.youtubeUrl ?? (meta.youtubeUrl && !mainVideo ? "Link YouTube chưa đúng" : undefined)}>
              <input id="p-youtube" type="text" inputMode="url" maxLength={300} placeholder="https://www.youtube.com/watch?v=…" value={meta.youtubeUrl} onChange={(e) => change({ youtubeUrl: e.target.value })} />
            </Field>
          </section>

          <section className="panel">
            <h2>Hiển thị trên Google</h2>
            <div className="google-preview" aria-label="Xem trước kết quả Google">
              <small>{siteHost} › truyen-thong › {slug}</small>
              <b>{seoTitle}</b>
              <p>{seoDescription}</p>
            </div>
            <ul className="checks">
              {checks.map(([ok, text]) => (
                <li key={text} className={ok ? "is-ok" : undefined}>
                  <Icon name={ok ? "check" : "clock"} size={16} /> {text}
                  <span className="sr-only">{ok ? "đạt" : "chưa đạt"}</span>
                </li>
              ))}
            </ul>
            <Field id="p-slug" label="Địa chỉ bài" hint={live ? "Giữ cố định vì bài đã lên web." : "Để trống thì lấy theo tiêu đề."} error={errors.slug}>
              <input id="p-slug" type="text" maxLength={150} disabled={live} placeholder={slug} value={live ? post!.slug : meta.slug} onChange={(e) => { setSlugTouched(e.target.value !== ""); change({ slug: e.target.value }); }} />
            </Field>
            <Field id="p-seo-title" label="Tiêu đề riêng cho Google" hint="Để trống thì dùng tiêu đề bài." count={meta.seoTitle.length} max={65}>
              <input id="p-seo-title" type="text" maxLength={200} value={meta.seoTitle} onChange={(e) => change({ seoTitle: e.target.value })} />
            </Field>
            <Field id="p-seo-desc" label="Mô tả riêng cho Google" hint="Để trống thì dùng tóm tắt." count={meta.seoDescription.length} max={160}>
              <textarea id="p-seo-desc" rows={3} maxLength={300} value={meta.seoDescription} onChange={(e) => change({ seoDescription: e.target.value })} />
            </Field>
          </section>
        </div>
      </div>

      {dialog === "image" && editor && <MediaDialog kind="IMAGE" onClose={() => setDialog(null)} onPick={(m) => { setDialog(null); insertMedia(editor, m); }} />}
      {dialog === "cover" && <MediaDialog kind="IMAGE" onClose={() => setDialog(null)} onPick={(m) => { setDialog(null); changeCover(m); }} />}
      {dialog === "video" && editor && (
        <MediaDialog
          kind="VIDEO"
          onClose={() => setDialog(null)}
          onPick={(m) => { setDialog(null); insertMedia(editor, m); }}
          onYoutube={(id) => { setDialog(null); insertYoutube(editor, id); }}
        />
      )}
    </div>
  );
}
