"use server";

import { clientIpHash } from "@/lib/client-ip";
import { vnDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { CHECK_FIELDS, type FieldErrors } from "@/lib/form";
import { KINDS, parseSubmission } from "./schema";
import { createSubmission } from "./service";

export type FormState =
  | { status: "idle" }
  | { status: "done" }
  | { status: "error"; message: string; errors: FieldErrors; values: Record<string, string> };

export async function submitForm(_prev: FormState, form: FormData): Promise<FormState> {
  const kind = KINDS.find((k) => k === form.get("kind"));
  if (!kind) return { status: "error", message: "Yêu cầu không hợp lệ.", errors: {}, values: {} };

  const raw = Object.fromEntries(form);
  // Ô ẩn với người dùng. Có nội dung nghĩa là bot tự điền: báo thành công nhưng không lưu.
  if (raw.website) return { status: "done" };

  const values = Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  const now = new Date();
  const parsed = parseSubmission(kind, raw, vnDate(now));
  if (!parsed.ok) return { status: "error", message: CHECK_FIELDS, errors: parsed.errors, values };

  try {
    const result = await createSubmission(getDb(), parsed.data, { ipHash: await clientIpHash(), now });
    if (result.ok) return { status: "done" };
    return { status: "error", message: result.error, errors: result.field ? { [result.field]: result.error } : {}, values };
  } catch (e) {
    console.error("Không lưu được form", kind, e);
    return { status: "error", message: "Chưa gửi được do lỗi hệ thống. Vui lòng thử lại sau ít phút.", errors: {}, values };
  }
}
