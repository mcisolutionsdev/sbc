import { ArrowLink, EventCards, PageIntro } from "@/components/ui";
import { getClub, getEventsOfYear } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export const generateMetadata = pageMetadata("events");

export default async function EventsPage() {
  const { year } = await getClub();
  const events = await getEventsOfYear(year, ["MAJOR"]);
  return (
    <>
      <PageIntro
        title={`Sự kiện lớn năm ${year}`}
        lead="Các chương trình trọng tâm riêng của SBC Đại Việt."
        action={<ArrowLink href={PAGES.calendar.path}>Lịch sinh hoạt</ArrowLink>}
      />
      <EventCards events={events} />
    </>
  );
}
