import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";
import { formatDate, vnTime } from "@/lib/dates";
import { getEvent, getPost } from "@/lib/queries";
import { PAGES, type PageKey } from "@/lib/site";

const font = (file: string) => readFile(join(process.cwd(), "src", "assets", file));

/** Chỉ vẽ nội dung có thật trên web, không nhận chữ tự do từ địa chỉ. */
async function describe(key: string[]): Promise<{ label: string; title: string; detail: string } | null> {
  const [section, slug] = key;
  if (key.length === 1 && section && Object.hasOwn(PAGES, section)) {
    const page = PAGES[section as PageKey];
    return section === "home"
      ? { label: "Câu lạc bộ doanh nhân", title: "Gặp gỡ doanh nhân. Mở rộng giao thương.", detail: "Vì Việt Nam thịnh vượng" }
      : { label: page.nav, title: page.title, detail: "Câu lạc bộ doanh nhân SBC Đại Việt" };
  }
  if (key.length !== 2 || !slug) return null;
  if (section === "su-kien") {
    const e = await getEvent(slug);
    return e && { label: EVENT_TYPE_LABEL[e.type], title: e.title, detail: `${vnTime(e.startsAt)}, ${formatDate(e.day)} · ${e.place}` };
  }
  if (section === "truyen-thong") {
    const p = await getPost(slug);
    return p && { label: "Bản tin", title: p.title, detail: formatDate(p.day) };
  }
  return null;
}

export async function GET(_request: Request, { params }: RouteContext<"/og/[...key]">) {
  const content = await describe((await params).key);
  if (!content) return new Response("Không tìm thấy", { status: 404 });
  const [regular, bold, logo] = await Promise.all([
    font("Inter-Regular.ttf"),
    font("Inter-Bold.ttf"),
    readFile(join(process.cwd(), "public", "logo.png")),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(115deg, #044235 18%, #0a6b53)", color: "#fff", fontFamily: "Inter" }}>
        <div style={{ position: "absolute", right: -90, bottom: -130, width: 430, height: 430, borderRadius: 215, background: "#f1d786", opacity: 0.16 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div style={{ display: "flex", padding: "14px 20px", borderRadius: 16, background: "#fff" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- next/image không dùng được trong ImageResponse */}
            <img src={`data:image/png;base64,${logo.toString("base64")}`} width={122} height={56} alt="" />
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 1 }}>ĐẠI VIỆT</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#ffdf93" }}>{content.label}</div>
          <div style={{ fontSize: content.title.length > 60 ? 54 : 68, fontWeight: 700, lineHeight: 1.18, letterSpacing: -2 }}>
            {content.title.length > 120 ? `${content.title.slice(0, 117)}…` : content.title}
          </div>
        </div>
        <div style={{ fontSize: 28, color: "#d9f3e7" }}>{content.detail}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Inter", data: regular, weight: 400 },
        { name: "Inter", data: bold, weight: 700 },
      ],
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}
