import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";
const shouldStartServer = process.env.FACTORY_E2E_START_SERVER === "true";
const slowMo = Number(process.env.FACTORY_UAT_SLOW_MO_MS ?? "650");
const outputRoot = process.env.FACTORY_UAT_OUTPUT_DIR ?? "manual-uat-results/automated";

if (!Number.isFinite(slowMo) || slowMo < 0) {
  throw new Error("FACTORY_UAT_SLOW_MO_MS must be a non-negative number.");
}

export default defineConfig({
  testDir: "./e2e",
  outputDir: `${outputRoot}/artifacts`,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: `${outputRoot}/html-report`, open: "never" }],
    ["json", { outputFile: `${outputRoot}/results.json` }],
    ["junit", { outputFile: `${outputRoot}/results.xml` }],
  ],
  use: {
    baseURL,
    headless: process.env.FACTORY_UAT_HEADLESS === "true",
    launchOptions: { slowMo },
    trace: "on",
    screenshot: "on",
    video: "on",
    actionTimeout: 20_000,
    navigationTimeout: 30_000,
  },
  webServer: shouldStartServer
    ? {
        command: process.env.FACTORY_E2E_SERVER_COMMAND ?? "npm run dev",
        url: process.env.FACTORY_E2E_HEALTH_URL ?? `${baseURL}/login`,
        reuseExistingServer: true,
        timeout: 120_000,
      }
    : undefined,
  projects: [{ name: "slow-chromium", use: { ...devices["Desktop Chrome"] } }],
});
