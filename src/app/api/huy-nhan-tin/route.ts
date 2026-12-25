import { unsubscribe } from "@/features/members/service";
import { getDb } from "@/lib/db";
import { absoluteUrl } from "@/lib/site";

const token = (request: Request) => new URL(request.url).searchParams.get("ma") ?? "";

/** Nút "Huỷ đăng ký" của Gmail và Outlook gửi POST tới đây. */
export async function POST(request: Request) {
  await unsubscribe(getDb(), token(request));
  return new Response(null, { status: 200 });
}

/** Mở bằng trình duyệt thì chuyển sang trang có nút xác nhận, vì phần mềm quét link cũng mở GET. */
export function GET(request: Request) {
  return Response.redirect(absoluteUrl(`/huy-nhan-tin?ma=${encodeURIComponent(token(request))}`), 303);
}
