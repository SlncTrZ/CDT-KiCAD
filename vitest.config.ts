import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests-ts/**/*.test.ts"],
    environment: "node",
    reporters: ["verbose"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      // No fail-under threshold yet: first measure the baseline, then set
      // a threshold that CI can hold (see audit follow-up).
    },
  },
});
