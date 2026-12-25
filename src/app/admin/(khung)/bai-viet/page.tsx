import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { AdminHead, Pager, when } from "@/components/admin/parts";
import { Icon } from "@/components/Icon";
import { Empty, formatNumber, Tabs, Tag } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/features/auth/session";
import { isLive, workingFields } from "@/features/posts/service";
import { parsePage, parseQuery, pick, withParams } from "@/lib/admin-params";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Bài viết" };

const PATH = "/admin/bai-viet";
const PAGE_SIZE = 20;
const TABS = [[null, "Tất cả"], ["dang-hien", "Đang trên web"], ["nhap", "Bản nháp"], ["hen-gio", "Đã hẹn giờ"]] as const;

export default async function PostsPage({ searchParams }: PageProps<"/admin/bai-viet">) {
  await requireAdmin();
  const params = await searchParams;
  const view = pick(params.xem, ["dang-hien", "nhap", "hen-gio"] as const);
  const q = parseQuery(params.q);
  const page = parsePage(params.trang);
  const now = new Date();
  const where: Prisma.PostWhereInput = {
    ...(view === "dang-hien" && { publishedAt: { not: null, lte: now } }),
    ...(view === "nhap" && { publishedAt: null }),
    ...(view === "hen-gio" && { publishedAt: { gt: now } }),
    ...(q && { title: { contains: q } }),
  };
  const db = getDb();
  const [total, posts] = await Promise.all([
    db.post.count({ where }),
    db.post.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  return (
    <>
      <AdminHead title="Bài viết" lead={`${formatNumber(total)} bài${q ? ` khớp với “${q}”` : ""}.`}>
        <div className="row">
          <Form action={PATH} className="search">
            {view && <input type="hidden" name="xem" value={view} />}
            <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tiêu đề" aria-label="Tìm bài viết" />
            <button type="submit" className="btn btn-line">Tìm</button>
          </Form>
          <Link href={`${PATH}/moi`} className="btn btn-green"><Icon name="plus" size={17} /> Viết bài</Link>
        </div>
      </AdminHead>
      <Tabs label="Trạng thái" items={TABS.map(([key, text]) => ({ href: withParams(PATH, { xem: key, q }), text, active: key === view }))} />
      {posts.length === 0 ? (
        <Empty>Không có bài nào.</Empty>
      ) : (
        <div className="panel scroller">
          <table className="table">
            <thead><tr><th>Tiêu đề</th><th>Trạng thái</th><th>Ngày đăng</th><th>Sửa gần nhất</th></tr></thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="wrap-cell"><Link href={`${PATH}/${p.id}`}>{workingFields(p).title || "Chưa có tiêu đề"}</Link></th>
                  <td>
                    <Tag tone={isLive(p, now) ? "green" : "amber"}>{isLive(p, now) ? "Đang trên web" : p.publishedAt ? "Đã hẹn giờ" : "Bản nháp"}</Tag>{" "}
                    {p.draft !== null && <Tag tone="blue">Có phần sửa</Tag>}
                  </td>
                  <td>{p.publishedAt && when(p.publishedAt)}</td>
                  <td>{when(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / PAGE_SIZE)} href={(trang) => withParams(PATH, { xem: view, q, trang })} />
    </>
  );
}
