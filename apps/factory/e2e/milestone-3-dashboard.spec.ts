import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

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
    await loginAs(page, "gm@maharaja.local");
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

  test("kitchen dashboard is main-kitchen scoped and surfaces required KPI groups", async ({ page }) => {
    await loginAs(page, "kitchen@maharaja.local");
    await page.goto("/dashboard/kitchen");

    await expect(page.getByText("Scoped to Main Kitchen", { exact: true })).toBeVisible();
    await expect(page.getByText("Main kitchen pending requests", { exact: true })).toBeVisible();
    await expect(page.getByText("Main kitchen approved for dispatch", { exact: true })).toBeVisible();
    await expect(page.getByText("Main kitchen delivery confirmations", { exact: true })).toBeVisible();
    await expect(page.getByText("Main kitchen SLA risk", { exact: true })).toBeVisible();
  });
});
