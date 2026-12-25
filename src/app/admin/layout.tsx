import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = { title: { default: "Quản trị", template: "%s | Quản trị SBC Đại Việt" }, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: LayoutProps<"/admin">) {
  return children;
}
