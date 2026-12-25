import { Empty, formatNumber, IconBadge, MonthPicker, PageIntro, Panel, Tabs, Tag } from "@/components/ui";
import { parseMonth } from "@/lib/params";
import { getClub, getReports } from "@/lib/queries";
import type { MonthReport } from "@/lib/reports";
import { pageMetadata } from "@/lib/seo";
import { PAGES } from "@/lib/site";

export const generateMetadata = pageMetadata("report");
const { path } = PAGES.report;

const BREAKDOWN: { title: string; columns: [label: string, key: keyof MonthReport][] }[] = [
  { title: "Giao thương", columns: [["Giao dịch", "deals"], ["Triệu đồng", "amount"], ["Nhu cầu kết nối", "needs"]] },
  { title: "Hội viên", columns: [["Hội viên cuối tháng", "members"], ["Hồ sơ được duyệt", "joined"]] },
  { title: "Truyền thông", columns: [["Tin đã đăng", "posts"], ["Có liên kết YouTube", "videos"]] },
  { title: "Sinh hoạt", columns: [["Buổi đã chốt", "events"], ["Lượt tham dự", "attendance"], ["Khách mời", "guests"]] },
];

const show = (n: number | null) => (n === null ? "—" : formatNumber(n));

type Club = Awaited<ReturnType<typeof getClub>>;

function Targets({ club }: { club: Club }) {
  const cell = (value: number, isPercent: boolean) => (isPercent ? `${Math.round(value * 100)}%` : formatNumber(value));
  return (
    <Panel title={`Mục tiêu năm ${club.year}`} action={club.isDraft && <Tag tone="amber">Dự thảo</Tag>}>
      {club.targets.length === 0 ? <Empty /> : (
        <div className="scroller" tabIndex={0} role="region" aria-label="Bảng mục tiêu, cuộn ngang để xem hết">
          <table className="table">
            <thead>
              <tr>{["Chỉ tiêu", "Đơn vị", "Quý I", "Quý II", "Quý III", "Quý IV", "Năm"].map((h) => <th key={h} scope="col">{h}</th>)}</tr>
            </thead>
            <tbody>
              {club.targets.map((t) => (
                <tr key={t.id}>
                  <th scope="row">{t.label}</th>
                  <td>{t.unit}</td>
                  {[t.q1, t.q2, t.q3, t.q4, t.total].map((v, i) => <td key={i}>{cell(v, t.isPercent)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

async function Monthly({ club, month }: { club: Club; month: number }) {
  const reports = await getReports(club.year, club.plans);
  const current = reports[month - 1]!;
  const total = reports.reduce((sum, r) => sum + r.amount, 0);
  const peak = Math.max(1, ...reports.map((r) => r.amount));
  const percent = club.tradeTarget > 0 ? Math.round((total / club.tradeTarget) * 100) : null;
  const plan = club.plans.find((p) => p.month === month);
  const stats = [
    { icon: "trade", title: "Giao thương", value: `${formatNumber(current.amount)} tr`, text: `${current.deals} giao dịch đã duyệt` },
    { icon: "people", title: "Hội viên", value: show(current.members), text: "Số liệu cuối tháng" },
    { icon: "video", title: "Truyền thông", value: show(current.posts), text: "Bài và video đã đăng" },
    { icon: "calendar", title: "Lượt tham dự", value: show(current.attendance), text: `${current.events} buổi đã điểm danh` },
  ] as const;
  return (
    <>
      <MonthPicker month={month} year={club.year} href={(m) => `${path}?thang=${m}`} />
      <div className="grid grid-four">
        {stats.map((s) => (
          <section key={s.title} className="card">
            <div className="between"><h2 className="stat-title">{s.title}</h2><IconBadge name={s.icon} /></div>
            <p className="num">{s.value}</p>
            <small>{s.text}</small>
          </section>
        ))}
      </div>
      <div className="split">
        <Panel title={`Giao thương năm ${club.year}`} action={<Tag>Triệu đồng</Tag>}>
          <ul className="chart">
            {reports.map((r) => (
              <li key={r.month} className={r.month === month ? "is-current" : undefined}>
                <b>{r.amount > 0 ? formatNumber(r.amount) : "–"}</b>
                <span className="bar" style={{ height: `${(r.amount / peak) * 78}%` }} />
                <small>T{r.month}</small>
              </li>
            ))}
          </ul>
          {percent !== null && (
            <>
              <div className="progress" aria-hidden="true"><i style={{ width: `${Math.min(100, percent)}%` }} /></div>
              <p>Đã ghi nhận {formatNumber(total)} / {formatNumber(club.tradeTarget)} triệu đồng, đạt {percent}% mục tiêu năm{club.isDraft && " (dự thảo)"}.</p>
            </>
          )}
        </Panel>
        <Panel title={`Hoạt động tháng ${month}`}>
          {plan && <p className="hint">{plan.text}</p>}
          <ul className="rows">
            {([["Nhu cầu kết nối đã duyệt", current.needs], ["Khách mời trong số người dự", current.guests], ["Buổi đào tạo và workshop", current.learning]] as const).map(([label, value]) => (
              <li key={label} className="item"><span className="grow">{label}</span><b>{formatNumber(value)}</b></li>
            ))}
          </ul>
        </Panel>
      </div>
      <p className="note">Chỉ tính giao dịch đã đối soát. Số 0 hoặc dấu gạch ngang có thể do chưa cập nhật.</p>
      <Panel title="Báo cáo chi tiết">
        {BREAKDOWN.map(({ title, columns }) => (
          <details key={title}>
            <summary>{title}, tháng 1 – {month}</summary>
            <div className="scroller">
              <table className="table">
                <thead><tr><th scope="col">Tháng</th>{columns.map(([label]) => <th key={label} scope="col">{label}</th>)}</tr></thead>
                <tbody>
                  {reports.slice(0, month).map((r) => (
                    <tr key={r.month}><th scope="row">{r.month}</th>{columns.map(([label, key]) => <td key={label}>{show(r[key])}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        ))}
      </Panel>
    </>
  );
}

export default async function ReportPage({ searchParams }: PageProps<"/bao-cao">) {
  const query = await searchParams;
  const club = await getClub();
  const showTargets = query.xem === "muc-tieu";
  const month = parseMonth(query.thang, club.defaultMonth);
  return (
    <>
      <PageIntro title="Báo cáo & mục tiêu" lead="Kết quả tổng hợp của SBC Đại Việt theo tháng và kế hoạch năm." />
      <Tabs
        label="Loại báo cáo"
        items={[
          { href: `${path}?thang=${month}`, text: "Báo cáo tháng", active: !showTargets },
          { href: `${path}?xem=muc-tieu`, text: `Mục tiêu ${club.year}`, active: showTargets },
        ]}
      />
      {showTargets ? <Targets club={club} /> : <Monthly club={club} month={month} />}
    </>
  );
}
