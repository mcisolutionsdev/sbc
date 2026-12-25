import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Empty, EventRows, MonthPicker, PageIntro, Panel, Tabs, Tag } from "@/components/ui";
import { formatDate, monthGrid, monthOf, vnDate, vnTime } from "@/lib/dates";
import { parseMonth } from "@/lib/params";
import { getClub, getEventsOfYear, type EventView } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export const generateMetadata = pageMetadata("calendar");
const { path } = PAGES.calendar;

function MonthTable({ year, month, events }: { year: number; month: number; events: EventView[] }) {
  const grid = monthGrid(year, month);
  const weeks = Array.from({ length: grid.length / 7 }, (_, i) => grid.slice(i * 7, i * 7 + 7));
  const today = vnDate(new Date());
  return (
    <table className="calendar">
      <caption className="sr-only">Lịch tháng {month} năm {year}</caption>
      <thead>
        <tr>{["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => <th key={d} scope="col">{d}</th>)}</tr>
      </thead>
      <tbody>
        {weeks.map((week, i) => (
          <tr key={i}>
            {week.map((date, j) => {
              if (date === null) return <td key={j} />;
              const day = `${year}-${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
              const items = events.filter((e) => e.day === day);
              const first = items[0];
              return (
                <td key={j} className={day === today ? "is-today" : undefined}>
                  {first ? (
                    <Link
                      href={items.length === 1 ? `/su-kien/${first.slug}` : "#chuong-trinh"}
                      aria-label={`${formatDate(day)}: ${items.map((e) => e.title).join(", ")}`}
                    >
                      {date}
                      <small className="time">{vnTime(first.startsAt)}{items.length > 1 && ` +${items.length - 1}`}</small>
                      <small>{first.title}</small>
                    </Link>
                  ) : (
                    <span>{date}</span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function CalendarPage({ searchParams }: PageProps<"/lich">) {
  const query = await searchParams;
  const { year, defaultMonth, plans } = await getClub();
  const events = await getEventsOfYear(year);
  const wholeYear = query.xem === "nam";
  const month = parseMonth(query.thang, defaultMonth);
  const plan = plans.find((p) => p.month === month);
  const ofMonth = (m: number) => events.filter((e) => monthOf(e.day) === m);

  return (
    <>
      <PageIntro
        title="Lịch sinh hoạt"
        lead={`Lịch năm ${year} theo giờ Việt Nam (UTC+7).`}
        action={<a className="btn btn-line" href="/lich.ics" download><Icon name="calendar" /> Tải lịch về điện thoại</a>}
      />
      <Tabs
        label="Cách xem lịch"
        items={[
          { href: `${path}?thang=${month}`, text: "Theo tháng", active: !wholeYear },
          { href: `${path}?xem=nam`, text: "Cả năm", active: wholeYear },
        ]}
      />
      {wholeYear ? (
        <div className="grid">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const p = plans.find((x) => x.month === m);
            return (
              <article key={m} className="card year-card">
                <div className="between"><h2>Tháng {m}</h2>{p && <Tag>{p.topic}</Tag>}</div>
                <p>{p?.text ?? "Chưa có thông tin được công bố."}</p>
                <h3><Link href={`${path}?thang=${m}`} className="arrow-link">{ofMonth(m).length} hoạt động →</Link></h3>
              </article>
            );
          })}
        </div>
      ) : (
        <>
          <MonthPicker month={month} year={year} href={(m) => `${path}?thang=${m}`} />
          <div className="split">
            <Panel title={`Tháng ${month} năm ${year}`} action={plan && <Tag>{plan.topic}</Tag>}>
              <MonthTable year={year} month={month} events={ofMonth(month)} />
            </Panel>
            <div id="chuong-trinh" className="panel">
              <h2>Chương trình tháng {month}</h2>
              {plan && <p className="hint">{plan.text}</p>}
              {ofMonth(month).length > 0 ? <EventRows events={ofMonth(month)} /> : <Empty>Tháng này chưa có hoạt động được công bố.</Empty>}
            </div>
          </div>
        </>
      )}
    </>
  );
}
