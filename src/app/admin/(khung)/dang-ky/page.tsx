import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ActionForm, Submit, Textarea } from "@/components/admin/ActionForm";
import { AdminHead, KIND_LABEL, Pager, SubmissionTag, when } from "@/components/admin/parts";
import { Empty, formatNumber, Tabs, Tag } from "@/components/ui";
import { SubmissionKind, SubmissionStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/features/auth/session";
import { reviewAction } from "@/features/submissions/review-actions";
import { parsePage, parseQuery, pick, withParams } from "@/lib/admin-params";
import { formatDate, vnDate } from "@/lib/dates";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Hồ sơ gửi về" };

const PATH = "/admin/dang-ky";
const PAGE_SIZE = 20;
const STATUS_LABEL: Record<SubmissionStatus, string> = { PENDING: "Chờ duyệt", APPROVED: "Đã duyệt", REJECTED: "Đã từ chối" };

export default async function SubmissionsPage({ searchParams }: PageProps<"/admin/dang-ky">) {
  await requireAdmin();
  const params = await searchParams;
  const kind = pick(params.loai, Object.values(SubmissionKind));
  const status = pick(params["trang-thai"], Object.values(SubmissionStatus));
  const q = parseQuery(params.q);
  const page = parsePage(params.trang);
  const filters = { loai: kind, "trang-thai": status, q };

  const where: Prisma.SubmissionWhereInput = {
    ...(kind && { kind }),
    ...(status && { status }),
    ...(q && { OR: ["name", "company", "email", "phone", "dealRef"].map((field) => ({ [field]: { contains: q } })) }),
  };
  const db = getDb();
  const [total, rows] = await Promise.all([
    db.submission.count({ where }),
    db.submission.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { event: { select: { id: true, title: true } } } }),
  ]);

  return (
    <>
      <AdminHead title="Hồ sơ gửi về" lead={`${formatNumber(total)} hồ sơ${q ? ` khớp với “${q}”` : ""}.`}>
        <Form action={PATH} className="search">
          {kind && <input type="hidden" name="loai" value={kind} />}
          {status && <input type="hidden" name="trang-thai" value={status} />}
          <input type="search" name="q" defaultValue={q} placeholder="Tên, email, điện thoại, mã" aria-label="Tìm hồ sơ" />
          <button type="submit" className="btn btn-line">Tìm</button>
        </Form>
      </AdminHead>
      <Tabs
        label="Loại hồ sơ"
        items={[null, ...Object.values(SubmissionKind)].map((k) => ({ href: withParams(PATH, { ...filters, loai: k }), text: k ? KIND_LABEL[k] : "Tất cả", active: k === kind }))}
      />
      <Tabs
        label="Trạng thái"
        items={[null, ...Object.values(SubmissionStatus)].map((s) => ({ href: withParams(PATH, { ...filters, "trang-thai": s }), text: s ? STATUS_LABEL[s] : "Mọi trạng thái", active: s === status }))}
      />
      {rows.length === 0 && <Empty>Không có hồ sơ nào.</Empty>}
      {rows.map((s) => (
        <article key={s.id} className="panel record">
          <div className="between">
            <div>
              <h2>{s.name}</h2>
              <p>{s.company}</p>
            </div>
            <div className="row">
              <Tag tone="blue">{KIND_LABEL[s.kind]}</Tag>
              <SubmissionTag status={s.status} />
            </div>
          </div>
          <dl className="details">
            {s.email && <div><dt>Email</dt><dd><a href={`mailto:${s.email}`}>{s.email}</a></dd></div>}
            {s.phone && <div><dt>Điện thoại</dt><dd><a href={`tel:${s.phone}`}>{s.phone}</a></dd></div>}
            <div><dt>Gửi lúc</dt><dd>{when(s.createdAt)}</dd></div>
            {s.event && <div><dt>Sự kiện</dt><dd><Link href={`/admin/su-kien/${s.event.id}`}>{s.event.title}</Link></dd></div>}
            {s.kind === "TRADE" && (
              <>
                <div><dt>Đối tác</dt><dd>{s.partner}</dd></div>
                <div><dt>Mã giao dịch</dt><dd>{s.dealRef}</dd></div>
                <div><dt>Ngày giao dịch</dt><dd>{s.dealDate && formatDate(vnDate(s.dealDate))}</dd></div>
                <div><dt>Giá trị</dt><dd>{formatNumber(s.dealValue ?? 0)} triệu đồng</dd></div>
              </>
            )}
          </dl>
          {s.note && <p className="quote">{s.note}</p>}
          {s.proof && <p className="note">Căn cứ đối soát: {s.proof}</p>}
          <ActionForm action={reviewAction} hidden={{ id: s.id }} className="review" key={s.status}>
            {s.status === "PENDING" ? (
              <>
                {s.kind === "TRADE" && <Textarea name="proof" idPrefix={`d${s.id}`} label="Căn cứ đối soát của hai bên" hint="Ví dụ: số hợp đồng, số hoá đơn, người xác nhận. Cần có mới duyệt được." rows={2} maxLength={600} optional wide />}
                <Submit name="intent" value="approve">{s.kind === "JOIN" ? "Duyệt thành hội viên" : "Duyệt"}</Submit>
                <Submit name="intent" value="reject" tone="line">Từ chối</Submit>
              </>
            ) : (
              !(s.kind === "JOIN" && s.status === "APPROVED") && <Submit name="intent" value="reopen" tone="line">Chuyển về chờ duyệt</Submit>
            )}
          </ActionForm>
        </article>
      ))}
      <Pager page={page} pages={Math.ceil(total / PAGE_SIZE)} href={(trang) => withParams(PATH, { ...filters, trang })} />
    </>
  );
}
