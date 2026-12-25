import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";

/** Proxy phía trước phải tự đặt X-Real-IP, hoặc thêm địa chỉ thật vào cuối X-Forwarded-For. */
export async function clientIpHash() {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown";
  return createHmac("sha256", process.env.IP_HASH_SECRET ?? "dev").update(ip).digest("hex");
}
