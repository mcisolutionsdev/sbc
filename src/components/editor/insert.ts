import type { Editor, JSONContent } from "@tiptap/core";
import { NodeSelection, Selection } from "@tiptap/pm/state";
import type { Media } from "@/generated/prisma/browser";
import { mediaUrl } from "@/lib/media";
import { youtubeEmbed } from "@/lib/youtube";

/**
 * Chèn thành khối riêng ngay sau khối đang đứng, rồi đưa con trỏ xuống dưới.
 * insertContent của Tiptap thì thay luôn khối đang được chọn, nên chèn hai video liền nhau sẽ mất cái đầu.
 */
function insertBlock(editor: Editor, node: JSONContent, at?: number) {
  const { doc, selection } = editor.state;
  let range = { from: selection.to, to: selection.to };
  if (at !== undefined || !(selection instanceof NodeSelection)) {
    const $pos = at === undefined ? selection.$to : doc.resolve(at);
    if ($pos.parent.isTextblock) {
      const replacesEmptyLine = $pos.parent.type.name === "paragraph" && $pos.parent.content.size === 0;
      range = { from: replacesEmptyLine ? $pos.before() : $pos.after(), to: $pos.after() };
    } else range = { from: $pos.pos, to: $pos.pos };
  }
  editor.chain().focus().insertContentAt(range, node).run();
  // Chạy riêng, vì dòng trống ở cuối bài chỉ được tự thêm sau khi lệnh trên xong.
  editor.commands.command(({ tr }) => {
    const end = range.from + (tr.doc.nodeAt(range.from)?.nodeSize ?? 0);
    tr.setSelection(Selection.near(tr.doc.resolve(Math.min(end, tr.doc.content.size))));
    return true;
  });
}

export const insertMedia = (editor: Editor, media: Pick<Media, "kind" | "fileName" | "width" | "height">, at?: number) =>
  insertBlock(
    editor,
    media.kind === "IMAGE"
      ? { type: "figure", attrs: { src: mediaUrl(media.fileName), alt: "", width: media.width, height: media.height } }
      : { type: "videoFile", attrs: { src: mediaUrl(media.fileName) } },
    at,
  );

export const insertYoutube = (editor: Editor, id: string) => insertBlock(editor, { type: "youtube", attrs: { src: youtubeEmbed(id) } });
