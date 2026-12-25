import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ActionForm, Submit, Textarea } from "@/components/admin/ActionForm";
import { MemberFields } from "@/components/admin/MemberFields";
import { AdminHead, Pager } from "@/components/admin/parts";
import { Empty, formatNumber, Panel, Tag } from "@/components/ui";
import { requireAdmin } from "@/features/auth/session";
import { importMembersAction, saveMemberAction } from "@/features/members/actions";
import { parsePage, parseQuery, withParams } from "@/lib/admin-params";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Hội viên" };

const PATH = "/admin/hoi-vien";
const PAGE_SIZE = 50;

export default async function MembersPage({ searchParams }: PageProps<"/admin/hoi-vien">) {
  await requireAdmin();
  const params = await searchParams;
  const q = parseQuery(params.q);
  const page = parsePage(params.trang);
  const where = q ? { OR: ["name", "company", "email", "phone"].map((field) => ({ [field]: { contains: q } })) } : {};
  const db = getDb();
  const [total, reachable, members] = await Promise.all([
    db.member.count({ where }),
    db.member.count({ where: { active: true, emailOptOut: false, email: { not: null } } }),
    db.member.findMany({ where, orderBy: [{ active: "desc" }, { name: "asc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);

  return (
    <>
      <AdminHead title="Hội viên" lead={`${formatNumber(total)} người${q ? ` khớp với “${q}”` : ""}, ${formatNumber(reachable)} người nhận được email thông báo.`}>
        <Form action={PATH} className="search">
          <input type="search" name="q" defaultValue={q} placeholder="Tên, doanh nghiệp, liên hệ" aria-label="Tìm hội viên" />
          <button type="submit" className="btn btn-line">Tìm</button>
        </Form>
      </AdminHead>
      <div className="split">
        <Panel title="Thêm một người">
          <ActionForm action={saveMemberAction} resetOnDone>
            <MemberFields />
            <Submit>Thêm hội viên</Submit>
          </ActionForm>
        </Panel>
        <Panel title="Dán cả danh sách">
          <ActionForm action={importMembersAction} resetOnDone>
            <Textarea
              name="list"
              label="Chép từ Excel rồi dán vào đây"
              hint="Mỗi người một dòng, cột đầu là họ tên. Email, điện thoại và doanh nghiệp để cột nào cũng được."
              placeholder={"Nguyễn Văn An\tCông ty An Phát\tan@example.org\t0912345678"}
              rows={10}
              maxLength={300_000}
              wide
            />
            <Submit>Thêm danh sách</Submit>
          </ActionForm>
        </Panel>
      </div>
      {members.length === 0 ? (
        <Empty>{q ? "Không tìm thấy ai." : "Chưa có hội viên nào. Thêm người đầu tiên hoặc dán danh sách ở trên."}</Empty>
      ) : (
        <div className="panel scroller">
          <table className="table">
            <thead><tr><th>Họ tên</th><th>Doanh nghiệp</th><th>Email</th><th>Điện thoại</th><th>Thông báo</th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <th scope="row"><Link href={`${PATH}/${m.id}`}>{m.name}</Link></th>
                  <td className="wrap-cell">{m.company}</td>
                  <td>{m.email}</td>
                  <td>{m.phone}</td>
                  <td>
                    {!m.active ? <Tag tone="rose">Thôi sinh hoạt</Tag> : m.emailOptOut ? <Tag tone="amber">Tự ngừng nhận</Tag> : m.email ? <Tag>Có nhận</Tag> : <Tag tone="amber">Thiếu email</Tag>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / PAGE_SIZE)} href={(trang) => withParams(PATH, { q, trang })} />
    </>
  );
}
