import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Check, Input, Submit } from "@/components/admin/ActionForm";
import { EventFields, ScheduleFields } from "@/components/admin/EventFields";
import { AdminHead, AUDIENCE_LABEL, Danger, NotificationTag, SubmissionTag, when } from "@/components/admin/parts";
import { Icon } from "@/components/Icon";
import { Empty, Panel, Tag } from "@/components/ui";
import { requireAdmin } from "@/features/auth/session";
import { addRemindersAction, attendanceAction, cancelEventAction, deleteEventAction, updateEventAction } from "@/features/events/actions";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Sửa sự kiện" };

export default async function EventAdminPage({ params, searchParams }: PageProps<"/admin/su-kien/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const event =
    id &&
    (await getDb().event.findUnique({
      where: { id },
      include: {
        notifications: { orderBy: { sendAt: "asc" }, select: { id: true, subject: true, audience: true, status: true, sendAt: true, recipientCount: true } },
        submissions: { orderBy: { id: "asc" }, select: { id: true, name: true, company: true, email: true, phone: true, status: true, createdAt: true } },
      },
    }));
  if (!event) notFound();

  const started = event.startsAt <= new Date();
  const attending = event.submissions.filter((s) => s.status !== "REJECTED").length;
  const editable = !event.cancelledAt;

  return (
    <>
      <AdminHead title={event.title} lead={when(event.startsAt)} back={{ href: "/admin/su-kien", label: "Sự kiện" }}>
        <div className="row">
          {event.cancelledAt && <Tag tone="rose">Đã huỷ</Tag>}
          <Link href={`/su-kien/${event.slug}`} target="_blank" className="btn btn-line"><Icon name="external" size={16} /> Xem trên web</Link>
        </div>
      </AdminHead>
      {(await searchParams).moi === "1" && <p className="form-done" role="status">Đã tạo sự kiện. Sự kiện đang hiện trên web.</p>}

      {started && editable && (
        <Panel title="Điểm danh">
          <ActionForm action={attendanceAction} hidden={{ id: event.id }}>
            <div className="fields">
              <Input name="attendeeCount" label="Tổng số người dự" type="number" min={0} defaultValue={event.attendeeCount} optional />
              <Input name="guestCount" label="Trong đó khách mời" type="number" min={0} defaultValue={event.guestCount} optional />
            </div>
            <Submit>Lưu điểm danh</Submit>
          </ActionForm>
        </Panel>
      )}

      <div className="split">
        <Panel title={`Người đăng ký (${attending})`}>
          {event.submissions.length === 0 ? (
            <Empty>Chưa có ai đăng ký.</Empty>
          ) : (
            <div className="scroller">
              <table className="table">
                <thead><tr><th>Họ tên</th><th>Liên hệ</th><th>Trạng thái</th></tr></thead>
                <tbody>
                  {event.submissions.map((s) => (
                    <tr key={s.id}>
                      <th scope="row" className="wrap-cell">{s.name}<small>{s.company}</small></th>
                      <td>{s.email}<small>{s.phone}</small></td>
                      <td><SubmissionTag status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {event.submissions.length > 0 && <p className="note"><Link href="/admin/dang-ky?loai=SIGNUP" className="arrow-link">Duyệt hoặc từ chối đăng ký</Link></p>}
        </Panel>
        <Panel title="Thông báo">
          {event.notifications.length === 0 && <Empty>Chưa có thông báo nào.</Empty>}
          {event.notifications.map((n) => (
            <div key={n.id} className="item">
              <div className="grow">
                <Link href={`/admin/thong-bao/${n.id}`} className="item-title">{n.subject}</Link>
                <small>{AUDIENCE_LABEL[n.audience]} · {when(n.sendAt)}{n.recipientCount !== null && ` · ${n.recipientCount} người`}</small>
              </div>
              <NotificationTag status={n.status} />
            </div>
          ))}
          {!started && editable && (
            <details>
              <summary>Đặt thêm thông báo</summary>
              <ActionForm action={addRemindersAction} hidden={{ id: event.id }} resetOnDone>
                <ScheduleFields announceDefault="none" remindDefault={false} />
                <Submit>Đặt lịch gửi</Submit>
              </ActionForm>
            </details>
          )}
        </Panel>
      </div>

      {editable && (
        <Panel title="Thông tin sự kiện">
          <ActionForm action={updateEventAction} hidden={{ id: event.id }}>
            <EventFields event={event} />
            {attending > 0 && !started && <Check name="notify" label={`Gửi email cho ${attending} người đã đăng ký nếu đổi giờ hoặc địa điểm`} defaultChecked />}
            <Submit>Lưu thay đổi</Submit>
          </ActionForm>
        </Panel>
      )}

      {editable && !started && (
        <Danger summary="Huỷ sự kiện">
          <p>Sự kiện vẫn hiện trên web với nhãn Đã huỷ. Mọi email đã hẹn giờ sẽ dừng lại. Không mở lại được sau khi huỷ.</p>
          <ActionForm action={cancelEventAction} hidden={{ id: event.id }}>
            {attending > 0 && <Check name="notify" label={`Gửi email báo cho ${attending} người đã đăng ký`} defaultChecked />}
            <Submit tone="red">Huỷ sự kiện này</Submit>
          </ActionForm>
        </Danger>
      )}
      {event.submissions.length === 0 && (
        <Danger summary="Xoá sự kiện">
          <p>Dùng khi tạo nhầm. Sự kiện biến mất khỏi web và không khôi phục được.</p>
          <ActionForm action={deleteEventAction} hidden={{ id: event.id }}>
            <Submit tone="red">Xoá hẳn</Submit>
          </ActionForm>
        </Danger>
      )}
    </>
  );
}
