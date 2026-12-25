import { hangLimits } from "../../tooling/repository/scripts/test-limits.mjs";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    ...hangLimits,
    environment: "node",
    include: ["src/**/*.test.ts"],
    setupFiles: [...hangLimits.setupFiles, "./vitest.setup.ts"],
  },
});
