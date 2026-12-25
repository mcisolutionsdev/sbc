import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Không dùng env(): `prisma generate` phải chạy được cả khi chưa có .env.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
