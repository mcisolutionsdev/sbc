import { z } from "zod";
import { isValidDay } from "@/lib/dates";
import { email, fieldErrors, integer, optionalPhone, text, type FieldErrors } from "@/lib/form";

export const KINDS = ["JOIN", "NEED", "TRADE", "SIGNUP"] as const;
export type Kind = (typeof KINDS)[number];

export const LIMITS = { line: 200, ref: 100, note: 600, dealValue: 1_000_000 } as const;

const person = {
  name: text(LIMITS.line, "Vui lòng nhập họ và tên"),
  company: text(LIMITS.line, "Vui lòng nhập doanh nghiệp hoặc cá nhân"),
  email: email(),
  phone: optionalPhone,
  consent: z.literal("on", "Vui lòng đồng ý để CLB có thể liên hệ"),
};

const note = text(LIMITS.note, "Vui lòng nhập nội dung");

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
    dealValue: integer(1, LIMITS.dealValue, "Nhập số nguyên từ 1 đến 1.000.000 (triệu đồng)"),
  }),
  SIGNUP: z.object({ ...person, eventId: integer(1, 999_999_999, "Không tìm thấy sự kiện") }),
});

type Common = { name: string; company: string; email: string; phone: string | null };
export type SubmissionInput =
  | (Common & { kind: "JOIN" | "NEED"; note: string })
  | (Common & { kind: "TRADE"; note: string; partner: string; dealRef: string; dealDate: string; dealValue: number })
  | (Common & { kind: "SIGNUP"; eventId: number });

export function parseSubmission(
  kind: Kind,
  raw: Record<string, unknown>,
  today: string,
): { ok: true; data: SubmissionInput } | { ok: false; errors: FieldErrors } {
  const result = schemas(today)[kind].safeParse(raw);
  if (!result.success) return { ok: false, errors: fieldErrors(result.error) };
  const data = Object.fromEntries(Object.entries(result.data).filter(([key]) => key !== "consent"));
  return { ok: true, data: { kind, ...data } as SubmissionInput };
}
