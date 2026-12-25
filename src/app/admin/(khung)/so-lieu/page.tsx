import type { Metadata } from "next";
import { Fragment } from "react";
import { ActionForm, Check, Input, Submit } from "@/components/admin/ActionForm";
import { AdminHead } from "@/components/admin/parts";
import { Empty, Panel, Tabs } from "@/components/ui";
import { requireAdmin } from "@/features/auth/session";
import { savePlansAction, saveYearAction } from "@/features/plans/actions";
import { parseId } from "@/lib/admin-params";
import { vnDate, yearOf } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { resolveYear } from "@/lib/params";

export const metadata: Metadata = { title: "Kế hoạch năm" };

export default async function PlansPage({ searchParams }: PageProps<"/admin/so-lieu">) {
  await requireAdmin();
  const db = getDb();
  const years = (await db.clubYear.findMany({ orderBy: { year: "asc" }, select: { year: true } })).map((y) => y.year);
  const asked = parseId((await searchParams).nam);
  const year = asked && years.includes(asked) ? asked : resolveYear(years, yearOf(vnDate(new Date())));
  const club = await db.clubYear.findUnique({ where: { year }, include: { plans: { orderBy: { month: "asc" } } } });
  if (!club)
    return (
      <>
        <AdminHead title="Kế hoạch năm" />
        <Empty>Chưa có dữ liệu năm nào. Chạy lệnh npm run db:seed để tạo dữ liệu ban đầu.</Empty>
      </>
    );
  return (
    <>
      <AdminHead title={`Kế hoạch năm ${year}`} lead="Mục tiêu, chủ đề từng tháng và số hội viên dùng cho báo cáo trên web." />
      {years.length > 1 && <Tabs label="Năm" items={years.map((y) => ({ href: `/admin/so-lieu?nam=${y}`, text: String(y), active: y === year }))} />}
      <Panel title="Mục tiêu năm">
        <ActionForm action={saveYearAction} hidden={{ year }} key={`y${year}`}>
          <div className="fields">
            <Input name="targetSummary" label="Mục tiêu tóm tắt" maxLength={300} defaultValue={club.targetSummary} wide />
            <Input name="tradeTarget" label="Mục tiêu giao thương (triệu đồng)" type="number" min={1} defaultValue={club.tradeTarget} />
          </div>
          <Check name="isDraft" label="Mục tiêu còn là dự thảo" defaultChecked={club.isDraft} />
          <Submit>Lưu mục tiêu</Submit>
        </ActionForm>
      </Panel>
      <Panel title="Chủ đề và số hội viên từng tháng">
        <ActionForm action={savePlansAction} hidden={{ year }} key={`p${year}`}>
          <div className="plan-grid">
            {club.plans.map((p) => (
              <Fragment key={p.month}>
                <Input name={`topic-${p.month}`} label={`Tháng ${p.month}: chủ đề`} maxLength={120} defaultValue={p.topic} />
                <Input name={`text-${p.month}`} label="Nội dung" maxLength={300} defaultValue={p.text} />
                <Input name={`members-${p.month}`} label="Hội viên cuối tháng" type="number" min={0} defaultValue={p.members} optional />
              </Fragment>
            ))}
          </div>
          <Submit>Lưu 12 tháng</Submit>
        </ActionForm>
      </Panel>
    </>
  );
}
