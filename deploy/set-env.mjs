// Ghi một biến vào .env, giá trị đọc từ stdin để không lộ trong danh sách tiến trình.
// Cách dùng: printf '%s' "$gia_tri" | node deploy/set-env.mjs TEN_BIEN
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env";

const key = process.argv[2];
if (!/^[A-Z][A-Z0-9_]*$/.test(key ?? "")) throw new Error("Thiếu tên biến.");
const value = readFileSync(0, "utf8");
const before = existsSync(".env") ? readFileSync(".env", "utf8") : "";

// Next.js hiểu $ là tham chiếu biến khác, kể cả trong nháy đơn, nên phải viết \$.
const quote = value.includes("'") ? '"' : "'";
const line = `${key}=${quote}${value.replaceAll("$", "\\$")}${quote}`;
const kept = before.split("\n").filter((l) => !l.startsWith(`${key}=`));
writeFileSync(".env", `${kept.join("\n").trimEnd()}\n${line}\n`.trimStart(), { mode: 0o600 });

delete process.env[key];
if (nextEnv.loadEnvConfig(process.cwd()).combinedEnv[key] !== value) {
  writeFileSync(".env", before);
  console.error(`Không ghi được ${key}: giá trị có ký tự mà .env không giữ nguyên được.`);
  process.exit(1);
}
