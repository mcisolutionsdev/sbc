import type { Metadata } from "next";
import Link from "next/link";
import { AdminHead, Pager, when } from "@/components/admin/parts";
import { Icon } from "@/components/Icon";
import { Empty, Tabs, Tag } from "@/components/ui";
import { requireAdmin } from "@/features/auth/session";
import { parsePage, withParams } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";

export const metadata: Metadata = { title: "Sự kiện" };

const PATH = "/admin/su-kien";
const PAGE_SIZE = 20;

export default async function EventsPage({ searchParams }: PageProps<"/admin/su-kien">) {
  await requireAdmin();
  const params = await searchParams;
  const past = params.xem === "da-qua";
  const page = parsePage(params.trang);
  const now = new Date();
  const where = { startsAt: past ? { lte: now } : { gt: now } };
  const db = getDb();
  const [total, events] = await Promise.all([
    db.event.count({ where }),
    db.event.findMany({
      where,
      orderBy: { startsAt: past ? "desc" : "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { submissions: { where: { status: { not: "REJECTED" } } } } }, notifications: { where: { status: "SCHEDULED" }, select: { id: true } } },
    }),
  ]);

  return (
    <>
      <AdminHead title="Sự kiện" lead="Tạo lịch, hẹn giờ báo hội viên và xem ai đã đăng ký.">
        <Link href="/admin/su-kien/moi" className="btn btn-green"><Icon name="plus" size={17} /> Tạo sự kiện</Link>
      </AdminHead>
      <Tabs label="Thời gian" items={[{ href: PATH, text: "Sắp tới", active: !past }, { href: `${PATH}?xem=da-qua`, text: "Đã qua", active: past }]} />
      {events.length === 0 ? (
        <Empty>{past ? "Chưa có sự kiện nào đã qua." : "Chưa có sự kiện nào sắp tới."}</Empty>
      ) : (
        <div className="panel scroller">
          <table className="table">
            <thead>
              <tr><th>Chương trình</th><th>Thời gian</th><th>Loại</th><th>Đăng ký</th><th>{past ? "Đã dự" : "Email hẹn giờ"}</th></tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <th scope="row" className="wrap-cell">
                    <Link href={`${PATH}/${e.id}`}>{e.title}</Link> {e.cancelledAt && <Tag tone="rose">Đã huỷ</Tag>}
                  </th>
                  <td>{when(e.startsAt)}</td>
                  <td>{EVENT_TYPE_LABEL[e.type]}</td>
                  <td>{e._count.submissions}</td>
                  <td>{past ? (e.cancelledAt ? "" : (e.attendeeCount ?? <Tag tone="amber">Chưa điểm danh</Tag>)) : e.notifications.length || "Chưa có"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / PAGE_SIZE)} href={(trang) => withParams(PATH, { xem: past ? "da-qua" : null, trang })} />
    </>
  );
}
