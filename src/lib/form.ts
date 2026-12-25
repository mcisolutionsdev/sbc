import { z } from "zod";
import { normalizeEmail, normalizePhone } from "./contact";
import { fromVn, isValidDay } from "./dates";

export type FieldErrors = Record<string, string>;
export type ActionState = { ok: boolean; message: string; errors?: FieldErrors } | null;

export const failed = (message: string, errors?: FieldErrors): ActionState => ({ ok: false, message, errors });
export const done = (message: string): ActionState => ({ ok: true, message });
export const CHECK_FIELDS = "Vui lòng kiểm tra các ô được đánh dấu.";

const clean = (v: unknown) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : "");

export const text = (max: number, empty: string) =>
  z.preprocess(clean, z.string().min(1, empty).max(max, `Tối đa ${max} ký tự`));

export const optionalText = (max: number) =>
  z.preprocess(clean, z.string().max(max, `Tối đa ${max} ký tự`)).transform((v) => v || null);

export const integer = (min: number, max: number, message: string) =>
  z.preprocess(
    (v) => (typeof v === "string" && /^\d{1,9}$/.test(v.trim()) ? Number(v) : Number.NaN),
    z.number(message).int(message).min(min, message).max(max, message),
  );

export const optionalInteger = (min: number, max: number, message: string) =>
  z.preprocess((v) => (clean(v) === "" ? null : v), z.null().or(integer(min, max, message)));

export const email = (empty = "Vui lòng nhập email") =>
  text(191, empty)
    .refine((v) => normalizeEmail(v) !== null, "Email chưa đúng")
    .transform((v) => normalizeEmail(v)!);

export const optionalEmail = optionalText(191)
  .refine((v) => v === null || normalizeEmail(v) !== null, "Email chưa đúng")
  .transform((v) => v && normalizeEmail(v));

export const optionalPhone = optionalText(30)
  .refine((v) => v === null || normalizePhone(v) !== null, "Số điện thoại chưa đúng")
  .transform((v) => v && normalizePhone(v));

export const checkbox = z.preprocess((v) => v === "on", z.boolean());

export const day = z.string("Vui lòng chọn ngày").refine(isValidDay, "Ngày chưa đúng");
export const time = z.string("Vui lòng nhập giờ").regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Giờ chưa đúng");

/** Ô `datetime-local`, hiểu theo giờ Việt Nam. */
export const vnDateTime = z
  .string("Vui lòng chọn thời điểm")
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, "Thời điểm chưa đúng")
  .refine((v) => isValidDay(v.slice(0, 10)), "Thời điểm chưa đúng")
  .transform((v) => fromVn(v.slice(0, 10), v.slice(11)));

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

export const isUniqueViolation = (e: unknown) => typeof e === "object" && e !== null && "code" in e && e.code === "P2002";
