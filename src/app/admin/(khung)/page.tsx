import Link from "next/link";
import { AdminHead, KIND_LABEL, when } from "@/components/admin/parts";
import { Icon } from "@/components/Icon";
import { Empty, Panel } from "@/components/ui";
import type { SubmissionKind } from "@/generated/prisma/enums";
import { requireAdmin } from "@/features/auth/session";
import { mailConfig } from "@/features/mail/config";
import { getDb } from "@/lib/db";

const REVIEWED: SubmissionKind[] = ["JOIN", "NEED", "TRADE"];

export default async function AdminHome() {
  const admin = await requireAdmin();
  const db = getDb();
  const now = new Date();
  const [pending, members, events, notifications, waiting, failedEmails, lastError] = await Promise.all([
    db.submission.groupBy({ by: ["kind"], where: { status: "PENDING" }, _count: true }),
    db.member.count({ where: { active: true } }),
    db.event.findMany({
      where: { startsAt: { gt: now }, cancelledAt: null },
      orderBy: { startsAt: "asc" },
      take: 5,
      select: { id: true, title: true, startsAt: true, _count: { select: { submissions: { where: { status: { not: "REJECTED" } } } } } },
    }),
    db.notification.findMany({ where: { status: "SCHEDULED" }, orderBy: { sendAt: "asc" }, take: 5, select: { id: true, subject: true, sendAt: true } }),
    db.email.count({ where: { status: { in: ["PENDING", "SENDING"] } } }),
    db.email.count({ where: { status: "FAILED", createdAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } } }),
    db.email.findFirst({ where: { status: "PENDING", lastError: { not: null } }, orderBy: { nextAttemptAt: "desc" }, select: { lastError: true } }),
  ]);
  const count = (kind: SubmissionKind) => pending.find((p) => p.kind === kind)?._count ?? 0;
  const hasMail = mailConfig() !== null;

  return (
    <>
      <AdminHead title={`Chào ${admin.name}`} lead="Những việc cần xử lý hôm nay.">
        <Link href="/admin/su-kien/moi" className="btn btn-green"><Icon name="plus" size={17} /> Tạo sự kiện</Link>
      </AdminHead>
      {!hasMail && (
        <p className="notice">
          <b>Chưa gửi được email.</b> Điền SMTP_HOST, SMTP_USER, SMTP_PASSWORD trong tệp .env rồi khởi động lại web.
          {waiting > 0 && ` Đang có ${waiting} email chờ gửi.`}
        </p>
      )}
      {hasMail && lastError && (
        <p className="notice">
          <b>Gửi email đang gặp lỗi, hệ thống sẽ tự thử lại.</b> {lastError.lastError}
        </p>
      )}
      <ul className="stats">
        {REVIEWED.map((kind) => (
          <li key={kind}>
            <Link href={`/admin/dang-ky?loai=${kind}&trang-thai=PENDING`}>
              <small>{KIND_LABEL[kind]} chờ duyệt</small>
              <b className="num">{count(kind)}</b>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/admin/hoi-vien">
            <small>Hội viên đang sinh hoạt</small>
            <b className="num">{members}</b>
          </Link>
        </li>
      </ul>
      <div className="split">
        <Panel title="Sự kiện sắp tới" action={<Link href="/admin/su-kien" className="arrow-link">Xem tất cả</Link>}>
          {events.length === 0 && <Empty>Chưa có sự kiện nào sắp tới.</Empty>}
          {events.map((e) => (
            <div key={e.id} className="item">
              <div className="grow">
                <Link href={`/admin/su-kien/${e.id}`} className="item-title">{e.title}</Link>
                <small>{when(e.startsAt)}</small>
              </div>
              <small>{e._count.submissions} đăng ký</small>
            </div>
          ))}
        </Panel>
        <Panel title="Email đã hẹn giờ" action={<Link href="/admin/thong-bao" className="arrow-link">Xem tất cả</Link>}>
          {notifications.length === 0 && <Empty>Chưa hẹn giờ gửi thông báo nào.</Empty>}
          {notifications.map((n) => (
            <div key={n.id} className="item">
              <div className="grow">
                <Link href={`/admin/thong-bao/${n.id}`} className="item-title">{n.subject}</Link>
                <small>Gửi lúc {when(n.sendAt)}</small>
              </div>
            </div>
          ))}
          {failedEmails > 0 && <p className="hint">Có {failedEmails} email không gửi được trong 7 ngày qua. Mở từng thông báo để xem lý do.</p>}
        </Panel>
      </div>
    </>
  );
}
