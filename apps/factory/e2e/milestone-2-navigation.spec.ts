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

  test("inventory search is Back-safe and stock View preserves page context", async ({ page }) => {
    await loginAs(page, "inventory", /\/dashboard\/inventory$/);

    const search = page.getByRole("searchbox", { name: "Search stock by SKU, item, or location" });
    await search.fill("chicken");
    await expect(page).toHaveURL(/\?q=chicken$/);

    await page.getByRole("link", { name: "Suppliers" }).click();
    await expect(page).toHaveURL(/\/dashboard\/suppliers$/);
    await expect(page.getByRole("heading", { name: "Suppliers", level: 1 })).toBeVisible();
    await page.goBack();
    await expect(search).toHaveValue("chicken");

    const stockRow = page.locator("tbody tr").filter({ hasText: "RAW-CHICKEN" }).first();
    const viewStock = stockRow.getByRole("button", { name: "View stock details" });
    const urlBeforeView = page.url();
    await viewStock.click();
    const details = page.getByRole("dialog", { name: "View stock details" });
    await expect(details).toBeVisible();
    await expect(details).toContainText("RAW-CHICKEN");
    await expect(details).toContainText("Quantity");
    await expect(details).toContainText("WAC / g");
    await expect(details).toContainText("Stock Value");
    expect(page.url()).toBe(urlBeforeView);

    await page.keyboard.press("Escape");
    await expect(details).toBeHidden();
    await expect(viewStock).toBeFocused();
    await expect(search).toHaveValue("chicken");
  });

  test("goods receipt pickers search labels and dirty navigation is guarded", async ({ page }) => {
    await loginAs(page, "inventory", /\/dashboard\/inventory$/);
    await page.goto("/dashboard/inventory/new-goods-receipt");

    // The workflow starts empty; the form lives in the shared dialog.
    await page.getByRole("button", { name: "Add New Line" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });
    await expect(form).toBeVisible();

    const supplier = form.getByRole("combobox", { name: "Supplier dropdown" });
    await supplier.click();
    await supplier.fill("Cairo");
    await expect(page.getByRole("option", { name: "Cairo Spice House" })).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(1);
    await supplier.press("Escape");

    const sku = form.getByRole("combobox", { name: "SKU dropdown" }).first();
    await sku.click();
    await sku.fill("sanitizer");
    await expect(page.getByRole("option", { name: /CONS-SANITIZER/ })).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(1);
    await sku.press("Enter");

    // Commit a valid line so the draft becomes dirty.
    await form.getByRole("spinbutton", { name: "Quantity (grams)" }).fill("100");
    await form.getByRole("spinbutton", { name: "Unit price per gram" }).fill("0.5");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);

    await page.goBack();
    const guard = page.getByRole("dialog", { name: "Unsaved changes" });
    await expect(guard).toBeVisible();
    await guard.getByRole("button", { name: "Keep editing" }).click();
    await expect(page).toHaveURL(/\/dashboard\/inventory\/new-goods-receipt$/);

    await page.goBack();
    await expect(guard).toBeVisible();
    await guard.getByRole("button", { name: "Leave without saving" }).click();
    await expect(page).toHaveURL(/\/dashboard\/inventory$/);
    await expect(page.getByRole("heading", { name: "Inventory Data" })).toBeVisible();
  });

  test("approval and recipe table rows expose Back-safe URL detail state", async ({ page }) => {
    await loginAs(page, "gm", /\/dashboard$/);

    await page.goto("/dashboard#approval-workspace");
    await page.locator("tbody tr").first().click({ position: { x: 30, y: 20 } });
    await expect(page).toHaveURL(/\?approval=/);
    await expect(page.getByText("Complete decision context for the selected approval.")).toBeVisible();
    await expect(page.getByText("Estimated cost impact")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard#approval-workspace$/);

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
