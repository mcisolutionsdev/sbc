import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { ArrowLink, Breadcrumbs, Panel, Tag, timeRange } from "@/components/ui";
import { SubmissionForm } from "@/features/submissions/SubmissionForm";
import { formatDate, monthOf, weekday } from "@/lib/dates";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";
import { getEvent, type EventView } from "@/lib/queries";
import { buildMetadata, eventLd } from "@/lib/seo";
import { PAGES } from "@/lib/site";
import { turnstileConfig } from "@/lib/turnstile";

const summary = (e: EventView) =>
  `${EVENT_TYPE_LABEL[e.type]} của SBC Đại Việt, ${timeRange(e)} ${weekday(e.day)} ngày ${formatDate(e.day)}, ${e.place}.`;

export async function generateMetadata({ params }: PageProps<"/su-kien/[slug]">): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return { title: "Không tìm thấy sự kiện" };
  return buildMetadata({
    title: `${event.title}, ${formatDate(event.day)}`,
    description: summary(event),
    path: `/su-kien/${event.slug}`,
    image: `/og/su-kien/${event.slug}`,
  });
}

export default async function EventPage({ params }: PageProps<"/su-kien/[slug]">) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  return (
    <>
      <Breadcrumbs parent="events" current={event.title} path={`/su-kien/${event.slug}`} />
      <div className="detail-head">
        <Tag>{EVENT_TYPE_LABEL[event.type]}</Tag>
        <h1>{event.title}</h1>
      </div>
      <div className="split">
        <section id="dang-ky" className="panel">
          <h2>{event.isOpen ? "Đăng ký tham dự" : event.cancelledAt ? "Sự kiện đã huỷ" : "Đã đóng đăng ký"}</h2>
          {event.isOpen ? (
            <SubmissionForm siteKey={turnstileConfig()?.siteKey} kind="SIGNUP" eventId={event.id} submitLabel="Gửi đăng ký" />
          ) : (
            <>
              <p className="hint">
                {event.cancelledAt ? "Chương trình này không diễn ra như dự kiến. Mời anh chị xem các hoạt động khác." : "Sự kiện đã diễn ra hoặc đã đóng đăng ký."}
              </p>
              <ArrowLink href={PAGES.calendar.path}>Xem các hoạt động khác</ArrowLink>
            </>
          )}
        </section>
        <Panel title="Thông tin sự kiện">
          <dl className="facts">
            <div>
              <span className="icon"><Icon name="calendar" /></span>
              <div><dt>Ngày</dt><dd><time dateTime={event.day}>{weekday(event.day)}, {formatDate(event.day)}</time></dd></div>
            </div>
            <div>
              <span className="icon"><Icon name="clock" /></span>
              <div><dt>Giờ Việt Nam</dt><dd>{timeRange(event)}</dd></div>
            </div>
            <div>
              <span className="icon"><Icon name={event.isOnline ? "video" : "place"} /></span>
              <div><dt>Địa điểm</dt><dd>{event.place}</dd></div>
            </div>
          </dl>
          {event.description && <div className="prose"><p className="plain">{event.description}</p></div>}
          {event.isOpen && <a className="btn btn-line" href={`/su-kien/${event.slug}/lich.ics`} download><Icon name="calendar" /> Thêm vào lịch của tôi</a>}
          <p className="note"><ArrowLink href={`${PAGES.calendar.path}?thang=${monthOf(event.day)}`}>Lịch tháng {monthOf(event.day)}</ArrowLink></p>
        </Panel>
      </div>
      <JsonLd data={eventLd(event, event.description ?? summary(event))} />
    </>
  );
}
