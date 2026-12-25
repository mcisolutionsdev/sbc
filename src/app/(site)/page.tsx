import Link from "next/link";
import { Icon } from "@/components/Icon";
import { EventCards, Hero, IconBadge, PostCards, SectionHeading } from "@/components/ui";
import { getClub, getPosts, getUpcomingEvents } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export const generateMetadata = pageMetadata("home");

export default async function HomePage() {
  const [{ year }, events, { posts }] = await Promise.all([getClub(), getUpcomingEvents(3), getPosts({ perPage: 3 })]);
  const quick = [
    { page: PAGES.calendar, icon: "calendar", tone: undefined, title: "Lịch sinh hoạt", text: "Xem lịch 12 tháng" },
    { page: PAGES.academy, icon: "academy", tone: "blue", title: "Đào tạo", text: "Workshop thứ Năm" },
    { page: PAGES.events, icon: "people", tone: "amber", title: "Sự kiện lớn", text: `Chương trình năm ${year}` },
    { page: PAGES.report, icon: "chart", tone: "rose", title: "Báo cáo CLB", text: "Kết quả và mục tiêu" },
  ] as const;
  return (
    <>
      <Hero
        title={<>Gặp gỡ doanh nhân.<br />Mở rộng giao thương.</>}
        lead="Tìm đối tác, chia sẻ kinh nghiệm quản trị và tham gia các chương trình của cộng đồng SBC Đại Việt."
        actions={
          <>
            <Link href={PAGES.trade.path} className="btn btn-gold btn-large">Đăng ký giao thương <Icon name="arrow" /></Link>
            <Link href={PAGES.about.path} className="plain">Tìm hiểu về CLB →</Link>
          </>
        }
      />
      <nav className="quick" aria-label="Lối tắt">
        {quick.map(({ page, icon, tone, title, text }) => (
          <Link key={page.path} href={page.path}>
            <IconBadge name={icon} tone={tone} />
            <span>{title}<small>{text}</small></span>
          </Link>
        ))}
      </nav>
      <SectionHeading title="Hoạt động sắp tới" href={PAGES.calendar.path} linkLabel="Xem toàn bộ lịch" />
      <EventCards events={events} empty="Lịch hoạt động mới sẽ được công bố sớm." />
      <SectionHeading title="Tin từ Đại Việt" href={PAGES.media.path} linkLabel="Xem bản tin" />
      <PostCards posts={posts} />
    </>
  );
}
