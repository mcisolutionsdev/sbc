import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { MemberFields } from "@/components/admin/MemberFields";
import { AdminHead, Danger, when } from "@/components/admin/parts";
import { requireAdmin } from "@/features/auth/session";
import { deleteMemberAction, saveMemberAction } from "@/features/members/actions";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Sửa hội viên" };

export default async function MemberPage({ params }: PageProps<"/admin/hoi-vien/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const member = id && (await getDb().member.findUnique({ where: { id } }));
  if (!member) notFound();
  return (
    <>
      <AdminHead title={member.name} lead={`Thêm vào lúc ${when(member.createdAt)}.`} back={{ href: "/admin/hoi-vien", label: "Hội viên" }} />
      {member.emailOptOut && <p className="notice">Người này đã tự bấm ngừng nhận email, nên không nhận thông báo chung nữa.</p>}
      <section className="panel">
        <ActionForm action={saveMemberAction} hidden={{ id: member.id }}>
          <MemberFields member={member} />
          <Submit>Lưu</Submit>
        </ActionForm>
      </section>
      <Danger summary="Xoá hội viên">
        <p>Xoá hẳn khỏi danh sách và không khôi phục được. Người đã nghỉ thì nên bỏ dấu “Đang sinh hoạt” để giữ lại hồ sơ.</p>
        <ActionForm action={deleteMemberAction} hidden={{ id: member.id }}>
          <Submit tone="red">Xoá hẳn</Submit>
        </ActionForm>
      </Danger>
    </>
  );
}
