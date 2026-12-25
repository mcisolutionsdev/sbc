import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { AdminHead, AUDIENCE_LABEL, EMAIL_LABEL, NotificationTag, when } from "@/components/admin/parts";
import { Empty, Panel, Tag } from "@/components/ui";
import { requireAdmin } from "@/features/auth/session";
import { cancelNotificationAction, retryFailedAction } from "@/features/notifications/actions";
import { composeNotification, findRecipients } from "@/features/notifications/service";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Chi tiết thông báo" };

const TONE = { PENDING: "amber", SENDING: "amber", SENT: "green", FAILED: "rose" } as const;

export default async function NotificationPage({ params }: PageProps<"/admin/thong-bao/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const db = getDb();
  const n =
    id &&
    (await db.notification.findUnique({
      where: { id },
      include: { event: true, emails: { orderBy: [{ status: "desc" }, { id: "asc" }], take: 500, select: { id: true, toAddress: true, status: true, sentAt: true, lastError: true } } },
    }));
  if (!n) notFound();
  const planned = n.status === "SCHEDULED" ? (await findRecipients(db, n.audience, n.eventId)).length : null;
  const failedCount = n.emails.filter((e) => e.status === "FAILED").length;
  const { html } = composeNotification(n, n.event, n.audience === "MEMBERS" ? "xem-truoc" : null, siteUrl());

  return (
    <>
      <AdminHead title={n.subject} back={{ href: "/admin/thong-bao", label: "Thông báo" }}>
        <NotificationTag status={n.status} />
      </AdminHead>
      <div className="split">
        <Panel title="Email người nhận sẽ thấy">
          <iframe className="mail-preview" title="Xem trước email" srcDoc={html} sandbox="" />
        </Panel>
        <div>
          <Panel title="Lịch gửi">
            <dl className="details">
              <div><dt>Người nhận</dt><dd>{AUDIENCE_LABEL[n.audience]}</dd></div>
              <div><dt>{n.status === "SENT" ? "Đã gửi lúc" : "Hẹn gửi lúc"}</dt><dd>{when(n.sentAt ?? n.sendAt)}</dd></div>
              <div><dt>Số người</dt><dd>{planned ?? n.recipientCount ?? 0}{planned !== null && " (tính tới lúc này)"}</dd></div>
              {n.event && <div><dt>Sự kiện</dt><dd><Link href={`/admin/su-kien/${n.event.id}`}>{n.event.title}</Link></dd></div>}
            </dl>
            {n.kind === "REMINDER" && n.status === "SCHEDULED" && <p className="note">Giờ gửi tự dời theo khi sự kiện đổi giờ.</p>}
            {n.status === "SCHEDULED" && (
              <ActionForm action={cancelNotificationAction} hidden={{ id: n.id }}><Submit tone="line">Huỷ thông báo này</Submit></ActionForm>
            )}
          </Panel>
          {n.status === "SENT" && (
            <Panel title="Kết quả gửi">
              {n.emails.length === 0 && <Empty>Không có người nhận nào phù hợp lúc gửi.</Empty>}
              {n.emails.map((e) => (
                <div key={e.id} className="item">
                  <div className="grow">
                    <b className="break">{e.toAddress}</b>
                    <small>{e.lastError ?? (e.sentAt && when(e.sentAt))}</small>
                  </div>
                  <Tag tone={TONE[e.status]}>{EMAIL_LABEL[e.status]}</Tag>
                </div>
              ))}
              {failedCount > 0 && (
                <ActionForm action={retryFailedAction} hidden={{ id: n.id }}><Submit tone="line">Gửi lại {failedCount} email lỗi</Submit></ActionForm>
              )}
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
