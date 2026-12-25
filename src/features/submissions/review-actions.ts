"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/features/auth/session";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { done, failed, fieldErrors, optionalText, type ActionState } from "@/lib/form";
import { approveSubmission, rejectSubmission, reopenSubmission, type ReviewResult } from "./review";

const proofSchema = z.object({ proof: optionalText(600) });

export async function reviewAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = parseId(form.get("id"));
  if (!id) return failed("Không tìm thấy hồ sơ này.");
  const db = getDb();
  const intent = form.get("intent");
  const parsed = proofSchema.safeParse({ proof: form.get("proof") });
  if (!parsed.success) return failed("Căn cứ đối soát quá dài.", fieldErrors(parsed.error));
  const result: ReviewResult =
    intent === "approve"
      ? await approveSubmission(db, id, parsed.data.proof)
      : intent === "reject"
        ? await rejectSubmission(db, id)
        : intent === "reopen"
          ? await reopenSubmission(db, id)
          : { ok: false, error: "Thao tác không hợp lệ." };
  if (!result.ok) return failed(result.error, result.field ? { [result.field]: result.error } : undefined);
  revalidatePath("/", "layout");
  return done(result.message);
}
