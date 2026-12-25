/** Thiếu cấu hình thì dừng ngay lúc khởi động, thay vì để form hỏng âm thầm khi có người gửi. */
export function register() {
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
  const missing = ["DATABASE_URL", "SITE_URL", "IP_HASH_SECRET"].filter((key) => !process.env[key]);
  if (missing.length > 0) throw new Error(`Thiếu biến môi trường: ${missing.join(", ")}. Xem .env.example.`);
}
