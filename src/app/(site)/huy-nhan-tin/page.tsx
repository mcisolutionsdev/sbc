import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { unsubscribe } from "@/features/members/service";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Ngừng nhận email", robots: { index: false } };

async function confirm(form: FormData) {
  "use server";
  const ok = await unsubscribe(getDb(), String(form.get("ma") ?? ""));
  redirect(`/huy-nhan-tin?xong=${ok ? 1 : 0}`);
}

export default async function UnsubscribePage({ searchParams }: PageProps<"/huy-nhan-tin">) {
  const { ma, xong } = await searchParams;
  if (xong === "1")
    return (
      <div className="message">
        <h1>Đã ngừng nhận email</h1>
        <p>Anh chị sẽ không nhận thông báo sự kiện qua email nữa. Muốn nhận lại, vui lòng báo Ban Điều hành.</p>
      </div>
    );
  if (typeof ma !== "string" || xong === "0")
    return (
      <div className="message">
        <h1>Liên kết không còn dùng được</h1>
        <p>Vui lòng mở lại liên kết ở cuối email mới nhất, hoặc báo Ban Điều hành để được hỗ trợ.</p>
      </div>
    );
  return (
    <form action={confirm} className="message">
      <h1>Ngừng nhận email?</h1>
      <p>Anh chị sẽ không nhận thông báo sự kiện mới của SBC Đại Việt. Email về sự kiện anh chị đã đăng ký vẫn được gửi.</p>
      <input type="hidden" name="ma" value={ma} />
      <button type="submit" className="btn btn-green">Ngừng nhận email</button>
    </form>
  );
}
