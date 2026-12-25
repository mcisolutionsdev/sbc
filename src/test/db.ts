import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { connectionConfig } from "@/lib/connection";

/** Kiểm thử xoá dữ liệu nên chỉ chạy trên database có tên kết thúc bằng _test. */
export function testDb() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Thiếu TEST_DATABASE_URL, ví dụ mysql://USER:PASSWORD@localhost:3306/sbc_test");
  const config = connectionConfig(url);
  if (!config.database.endsWith("_test")) throw new Error(`Từ chối chạy kiểm thử trên database "${config.database}"`);
  return new PrismaClient({ adapter: new PrismaMariaDb(config) });
}
