import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["apps/server/test/**/*.test.ts", "packages/*/src/**/*.test.ts"] },
});
