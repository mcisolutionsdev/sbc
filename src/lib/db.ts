import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { connectionConfig } from "./connection";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function createClient() {
  return new PrismaClient({ adapter: new PrismaMariaDb(connectionConfig(process.env.DATABASE_URL)) });
}

/** Tạo khi dùng lần đầu, để `next build` chạy được mà không cần database. */
export function getDb(): PrismaClient {
  return (globalForDb.db ??= createClient());
}
