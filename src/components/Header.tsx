"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV, PAGES } from "@/lib/site";
import { Icon } from "./Icon";

export function Header() {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  // Menu gắn với trang đang mở, nên chuyển trang là tự đóng.
  const open = openAt === pathname;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (path: string) => (path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`));

  return (
    <div className="top">
      <header className="wrap header">
        <Link href="/" className="brand" aria-label="SBC Đại Việt, về trang chủ">
          <Image src="/logo.png" alt="" width={76} height={35} priority />
          <span>ĐẠI VIỆT</span>
        </Link>
        <nav id="menu-chinh" className={open ? "nav open" : "nav"} aria-label="Menu chính">
          {NAV.map((key) => {
            const { path, nav } = PAGES[key];
            return (
              <Link key={key} href={path} aria-current={isActive(path) ? "page" : undefined}>
                {nav}
              </Link>
            );
          })}
        </nav>
        <Link href={PAGES.join.path} className="btn btn-red">
          Gia nhập CLB <Icon name="arrow" />
        </Link>
        <button
          ref={toggle}
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="menu-chinh"
          aria-label={open ? "Đóng menu" : "Mở menu"}
          onClick={() => setOpenAt(open ? null : pathname)}
        >
          <Icon name={open ? "close" : "menu"} size={22} />
        </button>
      </header>
    </div>
  );
}
