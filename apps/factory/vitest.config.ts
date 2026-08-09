import { defineConfig } from "vitest/config";

/**
 * Unit tests for pure feature logic only — the decision maths behind the approval screen.
 * Component and flow coverage stays in Playwright (`test:e2e`); this exists so the rules
 * about what may be approved can be checked without booting a browser.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["features/**/*.test.ts"],
    globals: false,
  },
});
