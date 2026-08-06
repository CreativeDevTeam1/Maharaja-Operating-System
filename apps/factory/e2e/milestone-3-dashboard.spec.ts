import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const generalManagerUsername = process.env.FACTORY_E2E_GM_USERNAME ?? "gm@maharaja.local";
const kitchenManagerUsername = process.env.FACTORY_E2E_KITCHEN_USERNAME ?? "kitchen@maharaja.local";

async function loginAs(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.locator("#password:visible").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
}

test.describe("Milestone 3 dashboard contracts", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the dedicated role accounts.");

  test("general manager dashboard prioritizes four executive KPIs and the operational trend", async ({ page }) => {
    await loginAs(page, generalManagerUsername);
    await page.goto("/dashboard");

    for (const label of [
      "Pending approvals",
      "Discrepancies",
      "SLA breaches",
      "Expiry alerts",
    ]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByTestId("dashboard-kpi-section").locator(':scope > [data-slot="kpi-card"]')).toHaveCount(4);
    await expect(page.getByTestId("operational-trend-chart")).toBeVisible();
  });

  test("kitchen dashboard covers every kitchen and surfaces required KPI groups", async ({ page }) => {
    await loginAs(page, kitchenManagerUsername);
    await page.goto("/dashboard/kitchen");

    // One Kitchen Manager runs every kitchen, so the KPI row is unscoped.
    await expect(page.getByText(/^Across \d+ kitchens?$/)).toBeVisible();
    await expect(page.getByText("Pending requests", { exact: true })).toBeVisible();
    await expect(page.getByText("Approved for dispatch", { exact: true })).toBeVisible();
    await expect(page.getByText("Delivery confirmations", { exact: true })).toBeVisible();
    await expect(page.getByText("SLA risk", { exact: true })).toBeVisible();
  });
});
