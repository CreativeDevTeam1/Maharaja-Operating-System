import { defineConfig, devices } from "@playwright/test"

const externalBaseURL = process.env.STORYBOOK_BASE_URL

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  timeout: 60_000,
  expect: {
    timeout: 5_000,
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.01,
    },
  },
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 3 : undefined,
  reporter: [["list"]],
  outputDir: "test-results/visual",
  snapshotPathTemplate:
    "{testDir}/__snapshots__/{projectName}/{arg}{ext}",
  use: {
    baseURL: externalBaseURL ?? "http://127.0.0.1:6014",
    colorScheme: "light",
    contextOptions: { reducedMotion: "reduce" },
    locale: "en-US",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],
  webServer: externalBaseURL
    ? undefined
    : {
        command: "node scripts/serve-static.mjs storybook-static 6014",
        url: "http://127.0.0.1:6014/index.json",
        reuseExistingServer: false,
        timeout: 30_000,
      },
})
