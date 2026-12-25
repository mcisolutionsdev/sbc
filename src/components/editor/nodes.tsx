"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { mediaName, mediaUrl } from "@/lib/media";
import { youtubeEmbed, youtubeId } from "@/lib/youtube";

const imageAttrs = (img: Element | null) => {
  const name = mediaName(img?.getAttribute("src"));
  return name ? { src: mediaUrl(name), alt: img!.getAttribute("alt") ?? "", width: img!.getAttribute("width"), height: img!.getAttribute("height") } : false;
};

function FigureView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const { src, alt, width, height } = node.attrs as { src: string; alt: string; width: string | null; height: string | null };
  return (
    <NodeViewWrapper as="figure" className={selected ? "is-selected" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh trong khung soạn thảo */}
      <img src={src} alt={alt} width={width ?? undefined} height={height ?? undefined} data-drag-handle draggable />
      <NodeViewContent<"figcaption"> as="figcaption" className={node.content.size === 0 ? "is-empty" : undefined} />
      <div className="node-tools" contentEditable={false}>
        <label>
          Mô tả ảnh cho Google
          <input value={alt} maxLength={300} onChange={(e) => updateAttributes({ alt: e.target.value })} placeholder="Ảnh chụp gì, ở đâu?" />
        </label>
        <button type="button" onClick={deleteNode}>Bỏ ảnh</button>
      </div>
    </NodeViewWrapper>
  );
}

export const Figure = Node.create({
  name: "figure",
  group: "block",
  content: "inline*",
  draggable: true,
  isolating: true,
  addAttributes: () => ({ src: { default: null }, alt: { default: "" }, width: { default: null }, height: { default: null } }),
  parseHTML: () => [
    { tag: "figure", contentElement: (el) => el.querySelector<HTMLElement>("figcaption") ?? document.createElement("figcaption"), getAttrs: (el) => imageAttrs(el.querySelector("img")) },
    { tag: "img[src]", getAttrs: imageAttrs },
  ],
  renderHTML: ({ HTMLAttributes }) => ["figure", ["img", HTMLAttributes], ["figcaption", 0]],
  addNodeView: () => ReactNodeViewRenderer(FigureView),
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const { $from } = editor.state.selection;
        if ($from.parent.type.name !== this.name) return false;
        const after = $from.after();
        return editor.chain().insertContentAt(after, { type: "paragraph" }).setTextSelection(after + 1).run();
      },
    };
  },
});

function MediaFrame({ deleteNode, selected, label, children }: Pick<ReactNodeViewProps, "deleteNode" | "selected"> & { label: string; children: React.ReactNode }) {
  return (
    <NodeViewWrapper className={selected ? "media-node is-selected" : "media-node"} contentEditable={false}>
      {children}
      <div className="node-tools" data-drag-handle draggable>
        <span>{label}</span>
        <button type="button" onClick={deleteNode}>Bỏ video</button>
      </div>
    </NodeViewWrapper>
  );
}

export const Youtube = Node.create({
  name: "youtube",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [
    {
      tag: "iframe[src]",
      getAttrs: (el) => {
        const id = youtubeId(el.getAttribute("src") ?? "");
        return id ? { src: youtubeEmbed(id) } : false;
      },
    },
  ],
  renderHTML: ({ HTMLAttributes }) => ["div", { class: "video" }, ["iframe", mergeAttributes(HTMLAttributes, { allowfullscreen: "" })]],
  addNodeView: () =>
    ReactNodeViewRenderer(({ node, ...props }: ReactNodeViewProps) => (
      <MediaFrame {...props} label="Video YouTube">
        <div className="video"><iframe src={node.attrs.src as string} title="Video YouTube" loading="lazy" /></div>
      </MediaFrame>
    )),
});

export const VideoFile = Node.create({
  name: "videoFile",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [
    {
      tag: "video[src]",
      getAttrs: (el) => {
        const name = mediaName(el.getAttribute("src"));
        return name ? { src: mediaUrl(name) } : false;
      },
    },
  ],
  renderHTML: ({ HTMLAttributes }) => ["video", mergeAttributes(HTMLAttributes, { controls: "" })],
  addNodeView: () =>
    ReactNodeViewRenderer(({ node, ...props }: ReactNodeViewProps) => (
      <MediaFrame {...props} label="Video tải lên">
        <video src={`${node.attrs.src as string}#t=0.1`} controls preload="metadata" playsInline />
      </MediaFrame>
    )),
});
