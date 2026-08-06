import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const generalManagerUsername = process.env.FACTORY_E2E_GM_USERNAME ?? "gm";

async function loginAs(page: Page, username: string, home: RegExp) {
  await page.goto("/login");
  await page.locator("#email:visible").fill(username);
  await page.locator("#password:visible").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(home);
}

test.describe("Milestone 1 navigation contracts", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the dedicated role accounts.");

  test("Inventory Manager has one accessible Main Inventory navigation with all P0 entries", async ({ page }) => {
    await loginAs(page, "inventory", /\/dashboard$/);

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(primaryNav).toHaveCount(1);
    await expect(primaryNav.getByText("Main Inventory", { exact: true })).toBeVisible();
    await expect(primaryNav.getByRole("link", { name: "Employee Consumption" })).toHaveAttribute(
      "href",
      "/dashboard/inventory/employee-consumption-record",
    );
    await expect(primaryNav.getByRole("link", { name: "Kitchen Dispatch Queue" })).toHaveAttribute(
      "href",
      "/dashboard/inventory/kitchen-dispatch-queue",
    );
    await expect(primaryNav.getByRole("link", { name: "Saved Goods Receipts" })).toHaveAttribute(
      "href",
      "/dashboard/inventory/goods-receipts",
    );
    await expect(primaryNav.getByText("Workspace", { exact: true })).toHaveCount(0);
    await expect(primaryNav.getByText("Control", { exact: true })).toHaveCount(0);
    await expect(primaryNav.getByText("Quick Actions", { exact: true })).toHaveCount(0);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(primaryNav.getByRole("link", { name: "Maharaja Factory OS" })).toBeVisible();
    await expect(page).toHaveTitle("Dashboard — Maharaja Factory OS");
  });

  test("Kitchen Manager sees Kitchen Operations only and Recipes has valid scope and parent", async ({ page }) => {
    await loginAs(page, "kitchen", /\/dashboard\/kitchen$/);

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(primaryNav.getByText("Kitchen Operations", { exact: true })).toBeVisible();
    await expect(primaryNav.getByText("Main Inventory", { exact: true })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "Employee Consumption" })).toHaveCount(0);

    await primaryNav.getByRole("link", { name: "Recipes", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard\/production\/recipes$/);
    await expect(page).toHaveTitle("Recipes — Maharaja Factory OS");
    await expect(page.getByText("Kitchen Operations scope", { exact: true })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "breadcrumb" }).getByRole("link", { name: "Kitchen Operations" })).toHaveAttribute(
      "href",
      "/dashboard/kitchen",
    );
  });

  test("General Manager sees consolidated navigation without Branch Requests", async ({ page }) => {
    await loginAs(page, generalManagerUsername, /\/dashboard$/);

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    const groupLabels = primaryNav.locator('[data-sidebar="group-label"]');
    await expect(groupLabels.first()).toHaveText("Administration");
    for (const moduleName of ["Main Inventory", "Kitchen Operations", "Administration"]) {
      await expect(groupLabels.getByText(moduleName, { exact: true })).toBeVisible();
    }
    await expect(groupLabels.getByText("Branch Requests", { exact: true })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "Branch Requests", exact: true })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "Branch Distribution", exact: true })).toBeVisible();
    await expect(primaryNav.getByRole("link", { name: "Dashboard", exact: true })).toHaveCount(1);
    await expect(primaryNav.getByRole("link", { name: "General Manager", exact: true })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "Unified Approval Queue" })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "GM Approvals" })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "GM Approval Queue" })).toBeVisible();
    await page.goto("/dashboard/general-manager");
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/dashboard/general-manager/approvals");
    await expect(page).toHaveURL(/\/dashboard\/general-manager\/approvals$/);
    await expect(page).toHaveTitle("GM Approval Queue — Maharaja Factory OS");
  });
});
