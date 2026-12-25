import { z } from "zod";
import { contactKey } from "@/lib/contact";
import { isValidDay } from "@/lib/dates";

export const KINDS = ["JOIN", "NEED", "TRADE", "SIGNUP"] as const;
export type Kind = (typeof KINDS)[number];

export const LIMITS = { line: 200, ref: 100, note: 600, dealValue: 1_000_000 } as const;

const text = (max: number, empty: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : ""),
    z.string().min(1, empty).max(max, `Tối đa ${max} ký tự`),
  );

const person = {
  name: text(LIMITS.line, "Vui lòng nhập họ và tên"),
  company: text(LIMITS.line, "Vui lòng nhập doanh nghiệp hoặc cá nhân"),
  contact: text(LIMITS.line, "Vui lòng nhập số điện thoại hoặc email").refine(
    (v) => contactKey(v) !== null,
    "Số điện thoại hoặc email chưa đúng",
  ),
  consent: z.literal("on", "Vui lòng đồng ý để CLB có thể liên hệ"),
};

const note = text(LIMITS.note, "Vui lòng nhập nội dung");

const integer = (max: number, message: string) =>
  z.preprocess(
    (v) => (typeof v === "string" && /^\d{1,9}$/.test(v.trim()) ? Number(v) : Number.NaN),
    z.number(message).int(message).min(1, message).max(max, message),
  );

const schemas = (today: string) => ({
  JOIN: z.object({ ...person, note }),
  NEED: z.object({ ...person, note }),
  TRADE: z.object({
    ...person,
    note,
    partner: text(LIMITS.line, "Vui lòng nhập đối tác"),
    dealRef: text(LIMITS.ref, "Vui lòng nhập mã giao dịch").transform((v) => v.toUpperCase()),
    dealDate: z
      .string("Vui lòng chọn ngày giao dịch")
      .refine((v) => isValidDay(v) && v >= "2020-01-01", "Ngày giao dịch chưa đúng")
      .refine((v) => v <= today, "Ngày giao dịch không thể ở tương lai"),
    dealValue: integer(LIMITS.dealValue, "Nhập số nguyên từ 1 đến 1.000.000 (triệu đồng)"),
  }),
  SIGNUP: z.object({ ...person, eventId: integer(999_999_999, "Không tìm thấy sự kiện") }),
});

type Common = { name: string; company: string; contact: string; contactKey: string };
export type SubmissionInput =
  | (Common & { kind: "JOIN" | "NEED"; note: string })
  | (Common & { kind: "TRADE"; note: string; partner: string; dealRef: string; dealDate: string; dealValue: number })
  | (Common & { kind: "SIGNUP"; eventId: number });

export type FieldErrors = Record<string, string>;

export function parseSubmission(
  kind: Kind,
  raw: Record<string, unknown>,
  today: string,
): { ok: true; data: SubmissionInput } | { ok: false; errors: FieldErrors } {
  const result = schemas(today)[kind].safeParse(raw);
  if (!result.success) {
    const errors: FieldErrors = {};
    for (const issue of result.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, errors };
  }
  const data = Object.fromEntries(Object.entries(result.data).filter(([key]) => key !== "consent"));
  return { ok: true, data: { kind, ...data, contactKey: contactKey(result.data.contact) } as SubmissionInput };
}
