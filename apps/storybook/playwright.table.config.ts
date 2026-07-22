import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./e2e",
  testMatch: "table-card-layout.spec.ts",
  timeout: 60_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.01,
    },
  },
  reporter: [["list"]],
  outputDir: "test-results/table-layout",
  snapshotPathTemplate: "{testDir}/__snapshots__/table-layout/{projectName}/{arg}{ext}",
  use: {
    baseURL: "http://127.0.0.1:6015",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
})
