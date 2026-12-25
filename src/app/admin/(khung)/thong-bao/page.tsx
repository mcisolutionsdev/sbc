import type { Metadata } from "next";
import Link from "next/link";
import { AdminHead, AUDIENCE_LABEL, NotificationTag, Pager, when } from "@/components/admin/parts";
import { Icon } from "@/components/Icon";
import { Empty, Tabs } from "@/components/ui";
import { requireAdmin } from "@/features/auth/session";
import { mailConfig } from "@/features/mail/config";
import { parsePage, withParams } from "@/lib/admin-params";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Thông báo" };

const PATH = "/admin/thong-bao";
const PAGE_SIZE = 20;

export default async function NotificationsPage({ searchParams }: PageProps<"/admin/thong-bao">) {
  await requireAdmin();
  const params = await searchParams;
  const past = params.xem === "da-qua";
  const page = parsePage(params.trang);
  const where = { status: past ? { in: ["SENT" as const, "CANCELLED" as const] } : ("SCHEDULED" as const) };
  const db = getDb();
  const [total, rows] = await Promise.all([
    db.notification.count({ where }),
    db.notification.findMany({
      where,
      orderBy: { sendAt: past ? "desc" : "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { emails: { where: { status: "SENT" } } } } },
    }),
  ]);
  return (
    <>
      <AdminHead title="Thông báo" lead="Email gửi cho hội viên và người đã đăng ký sự kiện.">
        <Link href={`${PATH}/moi`} className="btn btn-green"><Icon name="plus" size={17} /> Soạn thông báo</Link>
      </AdminHead>
      {!mailConfig() && <p className="notice"><b>Chưa cấu hình máy chủ mail.</b> Thông báo vẫn được lưu và sẽ gửi khi có cấu hình.</p>}
      <Tabs label="Trạng thái" items={[{ href: PATH, text: "Đã hẹn giờ", active: !past }, { href: `${PATH}?xem=da-qua`, text: "Đã gửi và đã huỷ", active: past }]} />
      {rows.length === 0 ? (
        <Empty>{past ? "Chưa gửi thông báo nào." : "Không có thông báo nào đang hẹn giờ."}</Empty>
      ) : (
        <div className="panel scroller">
          <table className="table">
            <thead><tr><th>Tiêu đề</th><th>Người nhận</th><th>Gửi lúc</th><th>Kết quả</th></tr></thead>
            <tbody>
              {rows.map((n) => (
                <tr key={n.id}>
                  <th scope="row" className="wrap-cell"><Link href={`${PATH}/${n.id}`}>{n.subject}</Link></th>
                  <td>{AUDIENCE_LABEL[n.audience]}</td>
                  <td>{when(n.sentAt ?? n.sendAt)}</td>
                  <td>{n.status === "SENT" ? `${n._count.emails}/${n.recipientCount ?? 0} đã gửi` : <NotificationTag status={n.status} />}</td>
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
