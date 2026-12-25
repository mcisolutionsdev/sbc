import type { Metadata } from "next";
import { ActionForm, Check, Input, Select, Submit, Textarea } from "@/components/admin/ActionForm";
import { AdminHead, AUDIENCE_LABEL, when } from "@/components/admin/parts";
import { requireAdmin } from "@/features/auth/session";
import { createNotificationAction } from "@/features/notifications/actions";
import { findRecipients } from "@/features/notifications/service";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Soạn thông báo" };

export default async function NewNotificationPage() {
  const admin = await requireAdmin();
  const db = getDb();
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const [events, members] = await Promise.all([
    db.event.findMany({
      where: { cancelledAt: null, startsAt: { gte: since } },
      orderBy: { startsAt: "asc" },
      take: 200,
      select: { id: true, title: true, startsAt: true, _count: { select: { submissions: { where: { status: { not: "REJECTED" } } } } } },
    }),
    findRecipients(db, "MEMBERS", null),
  ]);
  return (
    <>
      <AdminHead title="Soạn thông báo" lead="Mỗi người nhận một email riêng, không thấy địa chỉ của nhau." back={{ href: "/admin/thong-bao", label: "Thông báo" }} />
      <ActionForm action={createNotificationAction}>
        <section className="panel">
          <div className="fields">
            <Select
              name="audience"
              label="Người nhận"
              options={[{ value: "MEMBERS", label: `${AUDIENCE_LABEL.MEMBERS} (${members.length} người)` }, { value: "REGISTRANTS", label: `${AUDIENCE_LABEL.REGISTRANTS} một sự kiện` }]}
            />
            <Select
              name="eventId"
              label="Sự kiện đính kèm"
              hint="Email sẽ có khung thời gian, địa điểm và tệp lịch."
              optional
              options={[{ value: "", label: "Không đính kèm" }, ...events.map((e) => ({ value: String(e.id), label: `${when(e.startsAt)} · ${e.title} (${e._count.submissions} đăng ký)` }))]}
            />
            <Input name="subject" label="Tiêu đề email" wide />
            <Textarea name="message" label="Nội dung" rows={9} maxLength={5000} hint="Cách một dòng trống để sang đoạn mới." wide />
          </div>
        </section>
        <section className="panel">
          <fieldset>
            <legend>Thời gian gửi</legend>
            <Check type="radio" name="when" value="now" label="Gửi ngay" defaultChecked />
            <Check type="radio" name="when" value="later" label="Hẹn giờ gửi" />
            <div className="if-later"><Input name="sendAt" label="Gửi lúc (giờ Việt Nam)" type="datetime-local" optional /></div>
          </fieldset>
        </section>
        <div className="row">
          <Submit name="intent" value="send">Lưu và gửi theo lịch</Submit>
          <Submit name="intent" value="test" tone="line">Gửi thử tới {admin.email}</Submit>
        </div>
      </ActionForm>
    </>
  );
}
