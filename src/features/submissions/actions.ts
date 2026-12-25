"use server";

import { mailConfig } from "@/features/mail/config";
import { clientIpHash } from "@/lib/client-ip";
import { vnDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { CHECK_FIELDS, type FieldErrors } from "@/lib/form";
import { siteUrl } from "@/lib/site";
import { turnstileConfig, verifyTurnstile } from "@/lib/turnstile";
import { KINDS, parseSubmission } from "./schema";
import { createSubmission } from "./service";

export type FormState =
  | { status: "idle" }
  /** `emailTo` là địa chỉ sẽ nhận email xác nhận, null khi web chưa gửi được mail. */
  | { status: "done"; emailTo: string | null }
  | { status: "error"; message: string; errors: FieldErrors; values: Record<string, string> };

export async function submitForm(_prev: FormState, form: FormData): Promise<FormState> {
  const kind = KINDS.find((k) => k === form.get("kind"));
  if (!kind) return { status: "error", message: "Yêu cầu không hợp lệ.", errors: {}, values: {} };

  const raw = Object.fromEntries(form);
  // Ô ẩn với người dùng. Có nội dung nghĩa là bot tự điền: báo thành công nhưng không lưu.
  if (raw.website) return { status: "done", emailTo: null };

  const values = Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  const now = new Date();
  const parsed = parseSubmission(kind, raw, vnDate(now));
  if (!parsed.ok) return { status: "error", message: CHECK_FIELDS, errors: parsed.errors, values };

  try {
    const turnstile = turnstileConfig();
    if (turnstile && !(await verifyTurnstile(turnstile.secret, raw["cf-turnstile-response"])))
      return { status: "error", message: "Chưa kiểm tra xong anh chị không phải là máy tự động. Đợi ô kiểm tra hiện dấu tích rồi bấm gửi lại.", errors: {}, values };
    const result = await createSubmission(getDb(), parsed.data, { ipHash: await clientIpHash(), now, siteUrl: siteUrl() });
    if (result.ok) return { status: "done", emailTo: result.emailed && mailConfig() ? parsed.data.email : null };
    return { status: "error", message: result.error, errors: result.field ? { [result.field]: result.error } : {}, values };
  } catch (e) {
    console.error("Không lưu được form", kind, e);
    return { status: "error", message: "Chưa gửi được do lỗi hệ thống. Vui lòng thử lại sau ít phút.", errors: {}, values };
  }
}
