import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  // Gói này chỉ có tác dụng khi Next.js build, ngoài ra nó luôn ném lỗi.
  "server-only": fileURLToPath(new URL("./src/test/empty.ts", import.meta.url)),
};

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: { name: "unit", include: ["src/**/*.test.ts"], exclude: ["src/**/*.db.test.ts"] },
      },
      {
        resolve: { alias },
        test: { name: "db", include: ["src/**/*.db.test.ts"], fileParallelism: false },
      },
    ],
  },
});
