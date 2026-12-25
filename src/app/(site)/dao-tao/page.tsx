import { EventCards, EventRows, PageIntro, Panel, Tabs } from "@/components/ui";
import type { EventType } from "@/generated/prisma/enums";
import { getClub, getEventsOfYear, getUpcomingEvents } from "@/lib/queries";
import { LEARNING_TYPES } from "@/lib/reports";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export const generateMetadata = pageMetadata("academy");

const FILTERS: { key?: string; text: string; types: EventType[] }[] = [
  { text: "Tất cả", types: LEARNING_TYPES },
  { key: "workshop", text: "Workshop thứ Năm", types: ["WORKSHOP"] },
  { key: "chuyen-de", text: "Đào tạo chuyên đề", types: ["TRAINING"] },
];

export default async function AcademyPage({ searchParams }: PageProps<"/dao-tao">) {
  const { loai } = await searchParams;
  const active = FILTERS.find((f) => f.key !== undefined && f.key === loai) ?? FILTERS[0]!;
  const { year } = await getClub();
  const [upcoming, all] = await Promise.all([getUpcomingEvents(12, active.types), getEventsOfYear(year, active.types)]);
  const past = all.filter((e) => !e.isOpen).reverse();
  const { path } = PAGES.academy;
  return (
    <>
      <PageIntro title="Đào tạo & Workshop" lead="Workshop thứ Năm dự kiến diễn ra trong 120 phút. Xem giờ cụ thể ở mỗi chương trình." />
      <Tabs label="Loại chương trình" items={FILTERS.map((f) => ({ href: f.key ? `${path}?loai=${f.key}` : path, text: f.text, active: f === active }))} />
      <EventCards events={upcoming} empty="Chưa có chương trình sắp tới. Lịch mới sẽ được công bố sớm." />
      {past.length > 0 && <Panel title="Đã diễn ra" className="section-heading"><EventRows events={past} /></Panel>}
    </>
  );
}
