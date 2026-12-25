"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "./Dialog";

const ICONS = {
  undo: "M4 9h10a6 6 0 0 1 0 12h-3 M4 9l5-5 M4 9l5 5",
  redo: "M20 9H10a6 6 0 0 0 0 12h3 M20 9l-5-5 M20 9l-5 5",
  bullet: "M9 6h12 M9 12h12 M9 18h12 M4 6h.01 M4 12h.01 M4 18h.01",
  ordered: "M10 6h11 M10 12h11 M10 18h11 M3 5l2-1v5 M3 14q3-2 3 0t-3 4h3",
  quote: "M4 7h6v6q0 4-4 5 M14 7h6v6q0 4-4 5",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1 M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  left: "M3 5h18 M3 10h11 M3 15h18 M3 20h11",
  center: "M3 5h18 M7 10h10 M3 15h18 M7 20h10",
  right: "M3 5h18 M10 10h11 M3 15h18 M10 20h11",
  justify: "M3 5h18 M3 10h18 M3 15h18 M3 20h18",
  image: "M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5 M15 9h.01",
  video: "M3 5h18v14H3z M10 9l5 3-5 3z",
  table: "M3 4h18v16H3z M3 10h18 M3 15h18 M10 4v16",
  rule: "M3 12h18",
  clear: "M6 5h12 M12 5l-3 14 M4 21L20 9",
} as const;

function Button({ label, icon, text, active, disabled, onClick }: { label: string; icon?: keyof typeof ICONS; text?: ReactNode; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {icon ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={ICONS[icon]} />
        </svg>
      ) : (
        text
      )}
    </button>
  );
}

function LinkDialog({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [error, setError] = useState("");
  const current = (editor.getAttributes("link").href as string | undefined) ?? "";
  const needsText = editor.state.selection.empty && !current;
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    let href = String(form.get("href")).trim();
    if (/^[^\s@/]+@[^\s@/]+\.\w+$/.test(href)) href = `mailto:${href}`;
    else if (!/^(https?:|mailto:|tel:|\/(?!\/))/i.test(href)) href = `https://${href}`;
    if (!href.startsWith("/") && !URL.canParse(href)) return setError("Địa chỉ chưa đúng.");
    const chain = editor.chain().focus();
    if (needsText) chain.insertContent({ type: "text", text: String(form.get("text")).trim() || href, marks: [{ type: "link", attrs: { href } }] }).run();
    else chain.extendMarkRange("link").setLink({ href }).run();
    onClose();
  }
  return (
    <Dialog title="Chèn liên kết" onClose={onClose}>
      <form onSubmit={onSubmit} className="admin-form">
        {needsText && (
          <div className="field">
            <label htmlFor="link-text">Chữ hiển thị</label>
            <input id="link-text" name="text" maxLength={300} />
          </div>
        )}
        <div className="field">
          <label htmlFor="link-href">Địa chỉ</label>
          <input id="link-href" name="href" defaultValue={current} placeholder="https://… hoặc /lich" required maxLength={2000} autoFocus />
          {error && <p className="field-error">{error}</p>}
        </div>
        <div className="row">
          <button type="submit" className="btn btn-green">Lưu liên kết</button>
          {current && (
            <button type="button" className="btn btn-line" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); onClose(); }}>
              Bỏ liên kết
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

export function Toolbar({ editor, onImage, onVideo }: { editor: Editor; onImage: () => void; onVideo: () => void }) {
  const [linking, setLinking] = useState(false);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: ([2, 3, 4] as const).find((level) => e.isActive("heading", { level })) ?? 0,
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"),
      center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }), justify: e.isActive({ textAlign: "justify" }),
      table: e.isActive("table"), undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();
  return (
    <div className="toolbar" role="toolbar" aria-label="Định dạng">
      <div>
        <Button label="Hoàn tác (Ctrl+Z)" icon="undo" disabled={!s.undo} onClick={() => run().undo().run()} />
        <Button label="Làm lại (Ctrl+Y)" icon="redo" disabled={!s.redo} onClick={() => run().redo().run()} />
      </div>
      <select
        aria-label="Kiểu đoạn"
        value={s.block}
        onChange={(e) => {
          const level = Number(e.target.value) as 0 | 2 | 3 | 4;
          if (level) run().setHeading({ level }).run();
          else run().setParagraph().run();
        }}
      >
        <option value={0}>Đoạn văn</option>
        <option value={2}>Tiêu đề lớn</option>
        <option value={3}>Tiêu đề vừa</option>
        <option value={4}>Tiêu đề nhỏ</option>
      </select>
      <div>
        <Button label="Đậm (Ctrl+B)" text={<b>B</b>} active={s.bold} onClick={() => run().toggleBold().run()} />
        <Button label="Nghiêng (Ctrl+I)" text={<i>I</i>} active={s.italic} onClick={() => run().toggleItalic().run()} />
        <Button label="Gạch chân (Ctrl+U)" text={<u>U</u>} active={s.underline} onClick={() => run().toggleUnderline().run()} />
        <Button label="Gạch ngang" text={<s>S</s>} active={s.strike} onClick={() => run().toggleStrike().run()} />
      </div>
      <div>
        <Button label="Danh sách chấm" icon="bullet" active={s.bullet} onClick={() => run().toggleBulletList().run()} />
        <Button label="Danh sách số" icon="ordered" active={s.ordered} onClick={() => run().toggleOrderedList().run()} />
        <Button label="Trích dẫn" icon="quote" active={s.quote} onClick={() => run().toggleBlockquote().run()} />
      </div>
      <div>
        <Button label="Căn trái" icon="left" active={!s.center && !s.right && !s.justify} onClick={() => run().unsetTextAlign().run()} />
        <Button label="Căn giữa" icon="center" active={s.center} onClick={() => run().setTextAlign("center").run()} />
        <Button label="Căn phải" icon="right" active={s.right} onClick={() => run().setTextAlign("right").run()} />
        <Button label="Căn đều" icon="justify" active={s.justify} onClick={() => run().setTextAlign("justify").run()} />
      </div>
      <div>
        <Button label="Liên kết" icon="link" active={s.link} onClick={() => setLinking(true)} />
        <Button label="Ảnh" icon="image" onClick={onImage} />
        <Button label="Video" icon="video" onClick={onVideo} />
        <Button label="Bảng" icon="table" active={s.table} disabled={s.table} onClick={() => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} />
        <Button label="Đường kẻ ngang" icon="rule" onClick={() => run().setHorizontalRule().run()} />
        <Button label="Xoá định dạng" icon="clear" onClick={() => run().unsetAllMarks().clearNodes().run()} />
      </div>
      {s.table && (
        <div className="table-tools">
          <Button label="Thêm hàng" text="Thêm hàng" onClick={() => run().addRowAfter().run()} />
          <Button label="Thêm cột" text="Thêm cột" onClick={() => run().addColumnAfter().run()} />
          <Button label="Xoá hàng" text="Xoá hàng" onClick={() => run().deleteRow().run()} />
          <Button label="Xoá cột" text="Xoá cột" onClick={() => run().deleteColumn().run()} />
          <Button label="Gộp hoặc tách ô" text="Gộp/tách ô" onClick={() => run().mergeOrSplit().run()} />
          <Button label="Xoá bảng" text="Xoá bảng" onClick={() => run().deleteTable().run()} />
        </div>
      )}
      {linking && <LinkDialog editor={editor} onClose={() => setLinking(false)} />}
    </div>
  );
}
