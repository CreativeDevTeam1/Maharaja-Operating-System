import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

async function loginAs(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
}

test.describe("Milestone 3 dashboard contracts", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the dedicated role accounts.");

  test("general manager dashboard shows the full KPI set", async ({ page }) => {
    await loginAs(page, "gm@maharaja.local");
    await page.goto("/dashboard/general-manager");

    for (const label of [
      "Inventory value",
      "Pending approvals",
      "Active batches",
      "Attendance per shift",
      "Discrepancies",
      "SLA breaches",
      "Partial fulfillments",
      "Expiry alerts",
      "AP balances",
      "Financial push log",
    ]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test("kitchen dashboard is main-kitchen scoped and surfaces required KPI groups", async ({ page }) => {
    await loginAs(page, "kitchen@maharaja.local");
    await page.goto("/dashboard/kitchen");

    await expect(page.getByText("Scoped to Main Kitchen", { exact: true })).toBeVisible();
    await expect(page.getByText("Main kitchen pending requests", { exact: true })).toBeVisible();
    await expect(page.getByText("Main kitchen stock on hand", { exact: true })).toBeVisible();
    await expect(page.getByText("Active production batches", { exact: true })).toBeVisible();
    await expect(page.getByText("BOM deviation flags", { exact: true })).toBeVisible();
  });
});
