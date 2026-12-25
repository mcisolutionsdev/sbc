import sanitizeHtml from "sanitize-html";
import { imageSrcSet, mediaName, mediaUrl } from "@/lib/media";
import { youtubeEmbed, youtubeId } from "@/lib/youtube";

const ALIGN = { "text-align": [/^(left|center|right|justify)$/] };
const positive = (v: string | undefined) => (v && /^[1-9]\d{0,4}$/.test(v) ? v : undefined);

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "strong", "em", "u", "s", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "hr", "a",
    "figure", "figcaption", "img", "video", "div", "iframe",
    "table", "tbody", "thead", "tr", "th", "td",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height", "srcset", "sizes", "loading", "decoding"],
    video: ["src", "controls", "preload", "playsinline"],
    div: ["class"],
    iframe: ["src", "title", "loading", "allow", "allowfullscreen"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
    ol: ["start"],
    p: ["style"], h2: ["style"], h3: ["style"], h4: ["style"],
  },
  allowedStyles: { p: ALIGN, h2: ALIGN, h3: ALIGN, h4: ALIGN },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  transformTags: {
    h1: "h2", h5: "h4", h6: "h4", b: "strong", i: "em", strike: "s", del: "s",
    a: (tagName, { href = "" }): sanitizeHtml.Tag => ({
      tagName,
      attribs: /^https?:/i.test(href) ? { href, target: "_blank", rel: "noopener noreferrer" } : { href },
    }),
    img: (tagName, attribs): sanitizeHtml.Tag => {
      const name = mediaName(attribs.src);
      if (!name?.endsWith(".webp")) return { tagName, attribs: {} };
      const width = positive(attribs.width);
      const height = positive(attribs.height);
      const srcset = imageSrcSet(name, width ? Number(width) : null);
      return {
        tagName,
        attribs: {
          src: mediaUrl(name), alt: (attribs.alt ?? "").trim().slice(0, 300),
          ...(width && height && { width, height }),
          ...(srcset && { srcset, sizes: "(max-width: 820px) 92vw, 760px" }),
          loading: "lazy", decoding: "async",
        },
      };
    },
    video: (tagName, attribs): sanitizeHtml.Tag => {
      const name = mediaName(attribs.src);
      // #t=0.1 để điện thoại hiện khung hình đầu thay vì ô đen.
      return { tagName, attribs: name && /\.(mp4|webm)$/.test(name) ? { src: `${mediaUrl(name)}#t=0.1`, controls: "", preload: "metadata", playsinline: "" } : {} };
    },
    iframe: (tagName, attribs): sanitizeHtml.Tag => {
      const id = youtubeId(attribs.src ?? "");
      return {
        tagName,
        attribs: id
          ? { src: youtubeEmbed(id), title: "Video YouTube", loading: "lazy", allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture", allowfullscreen: "" }
          : {},
      };
    },
    div: (tagName, attribs): sanitizeHtml.Tag => ({ tagName, attribs: attribs.class === "video" ? { class: "video" } : {} }),
  },
  exclusiveFilter: ({ tag, attribs, text, mediaChildren }) =>
    (["img", "video", "iframe"].includes(tag) && !attribs.src) ||
    (["figure", "div"].includes(tag) && !mediaChildren?.length && !text.trim()) ||
    (tag === "figcaption" && !text.trim()),
};

/** Mọi nội dung bài viết phải đi qua đây trước khi lưu, vì trang web hiện thẳng HTML này. */
export const cleanContent = (html: string) =>
  sanitizeHtml(html, OPTIONS)
    .replace(/(?:<p[^>]*>(?:\s|<br \/>)*<\/p>\s*)+$/, "")
    .trim();

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"' };

export const contentText = (html: string) =>
  sanitizeHtml(html.replace(/<\/(p|h\d|li|figcaption|t[dh])>|<br \/>/g, "$& "), { allowedTags: [], allowedAttributes: {} })
    .replace(/&(amp|lt|gt|quot);/g, (e) => ENTITIES[e]!)
    .replace(/\s+/g, " ")
    .trim();

/** Lấy từ các đoạn văn, bỏ tiêu đề, danh sách, bảng và chú thích ảnh. Cắt ở khoảng trắng để không đứt giữa chữ. */
export function excerptOf(html: string, max = 160) {
  const paragraphs = sanitizeHtml(html, { allowedTags: ["p", "br"], allowedAttributes: {}, nonTextTags: ["h2", "h3", "h4", "ul", "ol", "table", "figure"] });
  const text = contentText(paragraphs) || contentText(html);
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export const contentHasVideo = (html: string) => /<(iframe|video)\s/.test(html);
export const isBlank = (html: string) => !contentText(html) && !/<(img|video|iframe)\s/.test(html);
