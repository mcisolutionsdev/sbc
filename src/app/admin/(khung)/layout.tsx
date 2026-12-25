import Image from "next/image";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { Icon } from "@/components/Icon";
import { logoutAction } from "@/features/auth/actions";
import { requireAdmin } from "@/features/auth/session";
import { getDb } from "@/lib/db";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const pending = await getDb().submission.count({ where: { status: "PENDING", kind: { not: "SIGNUP" } } });
  return (
    <div className="admin">
      <a href="#noi-dung" className="skip">Tới nội dung chính</a>
      <aside className="admin-side">
        <Link href="/admin" className="brand" aria-label="Quản trị SBC Đại Việt">
          <Image src="/logo.png" alt="" width={56} height={26} />
          <span>QUẢN TRỊ</span>
        </Link>
        <AdminNav pending={pending} />
        <div className="admin-user">
          <Link href="/" target="_blank"><Icon name="external" size={16} /> Xem trang web</Link>
          <form action={logoutAction}>
            <button type="submit"><Icon name="logout" size={16} /> Đăng xuất</button>
          </form>
          <small title={admin.email}>{admin.name}</small>
        </div>
      </aside>
      <main id="noi-dung" className="admin-main">{children}</main>
    </div>
  );
}
