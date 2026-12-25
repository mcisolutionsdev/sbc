export async function register() {
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.NEXT_RUNTIME !== "nodejs") return;

  // Thiếu cấu hình thì dừng ngay lúc khởi động, thay vì để form hỏng âm thầm khi có người gửi.
  if (process.env.NODE_ENV === "production") {
    const missing = ["DATABASE_URL", "SITE_URL", "IP_HASH_SECRET"].filter((key) => !process.env[key]);
    if (missing.length > 0) throw new Error(`Thiếu biến môi trường: ${missing.join(", ")}. Xem .env.example.`);
  }
  if (process.env.DATABASE_URL) (await import("./features/mail/start")).startMailWorker();
}
