import { currentAdmin } from "@/features/auth/session";
import { LIMITS, removeStored, storeUpload, UploadError } from "@/features/media/storage";
import { getDb } from "@/lib/db";

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Nhận thẳng nội dung tệp trong thân yêu cầu, ghi dần ra đĩa nên video lớn không chiếm bộ nhớ. */
export async function POST(request: Request) {
  // Server Action tự kiểm tra nguồn gửi, còn route thì phải tự làm.
  if (request.headers.get("sec-fetch-site") !== "same-origin") return fail("Yêu cầu không hợp lệ.", 403);
  if (!(await currentAdmin())) return fail("Phiên đăng nhập đã hết. Mở tab mới, đăng nhập lại rồi tải tệp.", 401);
  if (Number(request.headers.get("content-length") ?? 0) > LIMITS.video) return fail("Tệp quá lớn, tối đa 300 MB.", 413);
  if (!request.body) return fail("Tệp trống.", 400);

  let originalName = "tep";
  try {
    originalName = decodeURIComponent(request.headers.get("x-file-name") ?? "").slice(0, 200) || "tep";
  } catch {}

  try {
    const stored = await storeUpload(request.body, originalName);
    try {
      const media = await getDb().media.create({ data: { ...stored, originalName } });
      return Response.json({ media });
    } catch (e) {
      await removeStored(stored.fileName);
      throw e;
    }
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message, 400);
    console.error("Không lưu được tệp tải lên", e);
    return fail("Chưa lưu được tệp do lỗi máy chủ. Vui lòng thử lại.", 500);
  }
}
