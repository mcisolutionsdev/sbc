import type { Metadata } from "next";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { EventFields, ScheduleFields } from "@/components/admin/EventFields";
import { AdminHead } from "@/components/admin/parts";
import { requireAdmin } from "@/features/auth/session";
import { createEventAction } from "@/features/events/actions";
import { findRecipients } from "@/features/notifications/service";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Tạo sự kiện" };

export default async function NewEventPage() {
  await requireAdmin();
  const recipients = await findRecipients(getDb(), "MEMBERS", null);
  return (
    <>
      <AdminHead title="Tạo sự kiện" lead={`Lưu xong là sự kiện hiện trên web. Email báo sẽ tới ${recipients.length} hội viên.`} back={{ href: "/admin/su-kien", label: "Sự kiện" }} />
      <ActionForm action={createEventAction}>
        <section className="panel"><EventFields /></section>
        <section className="panel">
          <h2>Thông báo qua email</h2>
          <div className="fieldsets"><ScheduleFields announceDefault="none" remindDefault /></div>
        </section>
        <Submit>Lưu sự kiện</Submit>
      </ActionForm>
    </>
  );
}
