import { buildIcs } from "@/lib/ics";
import { getCalendarFeed } from "@/lib/queries";
import { siteUrl } from "@/lib/site";

export async function GET() {
  return new Response(buildIcs(await getCalendarFeed(), siteUrl()), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="lich-sbc-dai-viet.ics"' },
  });
}
