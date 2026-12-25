import Link from "next/link";
import type { ReactNode } from "react";
import type { EmailStatus, NotificationStatus, SubmissionKind, SubmissionStatus } from "@/generated/prisma/enums";
import { Tag } from "@/components/ui";
import { formatDate, vnDate, vnTime } from "@/lib/dates";

export const KIND_LABEL: Record<SubmissionKind, string> = { JOIN: "Gia nhập", NEED: "Nhu cầu giao thương", TRADE: "Giao dịch", SIGNUP: "Đăng ký sự kiện" };
export const AUDIENCE_LABEL = { MEMBERS: "Toàn bộ hội viên", REGISTRANTS: "Người đã đăng ký" } as const;

/** 08:00, 19/06/2027 theo giờ Việt Nam. */
export const when = (d: Date) => `${vnTime(d)}, ${formatDate(vnDate(d))}`;

export function AdminHead({ title, lead, back, children }: { title: string; lead?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <div className="between admin-head">
      <div>
        {back && (
          <Link href={back.href} className="back">
            ← {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {children}
    </div>
  );
}

export function SubmissionTag({ status }: { status: SubmissionStatus }) {
  const [tone, label] = ({ PENDING: ["amber", "Chờ duyệt"], APPROVED: ["green", "Đã duyệt"], REJECTED: ["rose", "Đã từ chối"] } as const)[status];
  return <Tag tone={tone}>{label}</Tag>;
}

export function NotificationTag({ status }: { status: NotificationStatus }) {
  const [tone, label] = ({ SCHEDULED: ["amber", "Đã hẹn giờ"], SENT: ["green", "Đã gửi đi"], CANCELLED: ["rose", "Đã huỷ"] } as const)[status];
  return <Tag tone={tone}>{label}</Tag>;
}

export const EMAIL_LABEL: Record<EmailStatus, string> = { PENDING: "Đang chờ gửi", SENDING: "Đang gửi", SENT: "Đã gửi", FAILED: "Không gửi được" };

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Phân trang">
      {page > 1 && <Link href={href(page - 1)}>Trang trước</Link>}
      <span>
        Trang {page}/{pages}
      </span>
      {page < pages && <Link href={href(page + 1)}>Trang sau</Link>}
    </nav>
  );
}

/** Thao tác khó quay lại: phải mở ra đọc rồi mới thấy nút. */
export function Danger({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="danger">
      <summary>{summary}</summary>
      <div>{children}</div>
    </details>
  );
}
