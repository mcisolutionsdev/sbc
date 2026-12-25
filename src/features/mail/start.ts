import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site";
import { mailConfig } from "./config";
import { createSender } from "./transport";
import { runMailTick } from "./worker";

const INTERVAL_MS = 20_000;
const globalForWorker = globalThis as unknown as { sbcMailWorker?: boolean };

/** Chạy nền trong tiến trình web. Lượt sau chỉ bắt đầu khi lượt trước đã xong. */
export function startMailWorker() {
  if (globalForWorker.sbcMailWorker) return;
  globalForWorker.sbcMailWorker = true;
  const config = mailConfig();
  if (!config) {
    console.warn("Chưa cấu hình SMTP nên chưa gửi email. Xem SMTP_* trong .env.example.");
    return;
  }
  const { send } = createSender(config);
  const loop = async () => {
    try {
      const { serverError } = await runMailTick(getDb(), { now: () => new Date(), siteUrl: siteUrl(), send, ownerEmail: config.owner?.address });
      if (serverError) console.error("Máy chủ mail báo lỗi, sẽ thử lại sau:", serverError);
    } catch (e) {
      console.error("Lượt gửi mail bị lỗi, sẽ thử lại:", e);
    }
    setTimeout(loop, INTERVAL_MS).unref();
  };
  setTimeout(loop, 3_000).unref();
}
