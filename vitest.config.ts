import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["libs/rental-domain/tests/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["libs/database/tests/**/*.test.ts"],
          environment: "node",
          setupFiles: ["libs/testing/src/setup.ts"],
          fileParallelism: false,
        },
      },
    ],
  },
});
