import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";
const healthURL = process.env.FACTORY_E2E_HEALTH_URL ?? `${baseURL}/login`;
const shouldStartServer = process.env.FACTORY_E2E_START_SERVER === "true";
const serverCommand = process.env.FACTORY_E2E_SERVER_COMMAND ?? "npm run dev";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["html", { open: "never" }], ["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: shouldStartServer
    ? {
        command: serverCommand,
        url: healthURL,
        reuseExistingServer: true,
        timeout: 120_000,
      }
    : undefined,
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
