import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["apps/api-e2e/src/**/*.spec.ts"],
    setupFiles: ["apps/api-e2e/src/test-setup.ts"],
    environment: "node",
    fileParallelism: false,
    maxWorkers: 1,
  },
});
