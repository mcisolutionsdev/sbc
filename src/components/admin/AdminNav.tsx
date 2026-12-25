"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Tổng quan", icon: "home" },
  { href: "/admin/dang-ky", label: "Hồ sơ gửi về", icon: "inbox" },
  { href: "/admin/su-kien", label: "Sự kiện", icon: "calendar" },
  { href: "/admin/thong-bao", label: "Thông báo", icon: "mail" },
  { href: "/admin/bai-viet", label: "Bài viết", icon: "edit" },
  { href: "/admin/hoi-vien", label: "Hội viên", icon: "people" },
  { href: "/admin/so-lieu", label: "Kế hoạch năm", icon: "chart" },
];

export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label="Quản trị">
      {ITEMS.map(({ href, label, icon }) => (
        <Link key={href} href={href} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>
          <Icon name={icon} />
          {label}
          {href === "/admin/dang-ky" && pending > 0 && (
            <span className="count" aria-label={`${pending} chờ duyệt`}>
              {pending}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
