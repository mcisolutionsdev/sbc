import { buildIcs } from "@/lib/ics";
import { getEvent } from "@/lib/queries";
import { siteUrl } from "@/lib/site";

export async function GET(_request: Request, { params }: RouteContext<"/su-kien/[slug]/lich.ics">) {
  const event = await getEvent((await params).slug);
  if (!event) return new Response("Không tìm thấy", { status: 404 });
  return new Response(buildIcs([event], siteUrl(), event.title), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${event.slug}.ics"` },
  });
}
