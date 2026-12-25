import { z } from "zod";
import { normalizeEmail, normalizePhone } from "@/lib/contact";
import { checkbox, optionalEmail, optionalPhone, optionalText, text } from "@/lib/form";

export const memberSchema = z.object({
  name: text(200, "Vui lòng nhập họ và tên"),
  company: optionalText(200),
  email: optionalEmail,
  phone: optionalPhone,
  note: optionalText(600),
  active: checkbox,
});
export type MemberInput = z.infer<typeof memberSchema>;

export type MemberRow = { name: string; company: string | null; email: string | null; phone: string | null };

/**
 * Đọc danh sách dán từ Excel hoặc CSV. Tên ở cột đầu, các cột sau thứ tự nào cũng được:
 * email và số điện thoại được nhận ra theo nội dung, còn lại là doanh nghiệp.
 */
export function parseMemberList(raw: string): { rows: MemberRow[]; errors: string[] } {
  const rows: MemberRow[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const [i, line] of raw.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const cells = line.split(line.includes("\t") ? "\t" : /[,;]/).map((c) => c.trim().replace(/^"|"$/g, ""));
    if (i === 0 && cells.some((c) => /^(họ (và )?tên|tên|email)$/i.test(c))) continue;
    const [name = "", ...rest] = cells;
    const row: MemberRow = { name, company: null, email: null, phone: null };
    let error = !name || name.length > 200 ? "thiếu họ tên" : null;
    for (const cell of rest.filter(Boolean)) {
      if (cell.includes("@")) {
        row.email = normalizeEmail(cell);
        if (!row.email) error ??= `email chưa đúng: ${cell}`;
      } else if (/^[+\d][\d\s.()-]{6,}$/.test(cell)) {
        // Excel thường làm mất số 0 ở đầu.
        row.phone = normalizePhone(cell) ?? normalizePhone(`0${cell}`);
        if (!row.phone) error ??= `số điện thoại chưa đúng: ${cell}`;
      } else row.company = row.company ? `${row.company}, ${cell}`.slice(0, 200) : cell.slice(0, 200);
    }
    if (row.email && seen.has(row.email)) error ??= `trùng email: ${row.email}`;
    if (error) errors.push(`Dòng ${i + 1}: ${error}`);
    else {
      if (row.email) seen.add(row.email);
      rows.push(row);
    }
  }
  return { rows, errors };
}
