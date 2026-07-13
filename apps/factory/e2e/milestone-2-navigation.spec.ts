import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

async function loginAs(page: Page, username: string, home: RegExp) {
  await page.goto("/login");
  await page.locator("#email").fill(username);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(home);
}

test.describe("Milestone 2 navigation regressions", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the dedicated role accounts.");

  test("inventory search and selected stock are URL-backed and Back-safe", async ({ page }) => {
    await loginAs(page, "inventory", /\/dashboard\/inventory$/);

    const search = page.getByRole("searchbox", { name: "Search stock by SKU, item, or location" });
    await search.fill("chicken");
    await expect(page).toHaveURL(/\?q=chicken$/);

    await page.getByRole("link", { name: "Suppliers" }).click();
    await expect(page).toHaveURL(/\/dashboard\/suppliers$/);
    await expect(page.getByRole("heading", { name: "Suppliers" })).toBeVisible();
    await page.goBack();
    await expect(search).toHaveValue("chicken");

    const stockRow = page.locator("tbody tr").filter({ hasText: "RAW-CHICKEN" }).first();
    await stockRow.click({ position: { x: 30, y: 20 } });
    await expect(page).toHaveURL(/stockSku=.*stockLocation=/);
    await expect(page.getByText("Stock detail for the selected SKU and location.")).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\?q=chicken$/);
    await expect(search).toHaveValue("chicken");
  });

  test("goods receipt pickers search labels and dirty navigation is guarded", async ({ page }) => {
    await loginAs(page, "inventory", /\/dashboard\/inventory$/);
    await page.goto("/dashboard/inventory/new-goods-receipt");

    const supplier = page.getByRole("combobox", { name: "Supplier dropdown" });
    await supplier.click();
    await supplier.fill("Cairo");
    await expect(page.getByRole("option", { name: "Cairo Spice House" })).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(1);
    await supplier.press("Escape");

    const sku = page.getByRole("combobox", { name: "SKU dropdown" }).first();
    await sku.click();
    await sku.fill("sanitizer");
    await expect(page.getByRole("option", { name: /CONS-SANITIZER/ })).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(1);
    await sku.press("Escape");

    await page.getByRole("spinbutton").first().fill("100");
    await page.getByRole("link", { name: "Cancel" }).click();
    const dialog = page.getByRole("dialog", { name: "Unsaved changes" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep editing" }).click();
    await expect(page).toHaveURL(/\/dashboard\/inventory\/new-goods-receipt$/);

    await page.goBack();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Leave without saving" }).click();
    await expect(page).toHaveURL(/\/dashboard\/inventory$/);
    await expect(page.getByRole("heading", { name: "Inventory Data" })).toBeVisible();
  });

  test("approval and recipe table rows expose Back-safe URL detail state", async ({ page }) => {
    await loginAs(page, "gm", /\/dashboard$/);

    await page.goto("/dashboard/general-manager/approvals");
    await page.locator("tbody tr").first().click({ position: { x: 30, y: 20 } });
    await expect(page).toHaveURL(/\?approval=/);
    await expect(page.getByText("Complete decision context for the selected approval.")).toBeVisible();
    await expect(page.getByText("Estimated cost impact")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard\/general-manager\/approvals$/);

    await page.goto("/dashboard/production/recipes");
    await page.locator("tbody tr").filter({ hasText: "Beef Kofta" }).first().click({ position: { x: 30, y: 20 } });
    await expect(page).toHaveURL(/\?recipe=/);
    await expect(page.getByText("Current version, BOM lines, and governance actions.")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard\/production\/recipes$/);
  });

  test("production batch table rows create reloadable full-ID deep links", async ({ page }) => {
    await loginAs(page, "gm", /\/dashboard$/);
    await page.goto("/dashboard/production/batches");

    const batchRow = page.locator("tbody tr").filter({ hasText: "6df767ca-6f2" }).first();
    await batchRow.click({ position: { x: 30, y: 20 } });
    await expect(page).toHaveURL(/\/dashboard\/production\/batches\/[0-9a-f-]{36}$/);
    await expect(page.getByText("Record Stage", { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByText("Record Stage", { exact: true })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard\/production\/batches$/);
    await expect(page.getByText("Recent batches")).toBeVisible();
  });
});
