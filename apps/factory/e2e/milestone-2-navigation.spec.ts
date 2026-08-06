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

test.describe("Milestone 2 navigation regressions", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the dedicated role accounts.");

  test("inventory location filter is Back-safe and stock View preserves page context", async ({ page }) => {
    await loginAs(page, "inventory", /\/dashboard(?:\/inventory)?$/);
    await page.goto("/dashboard/inventory");

    const location = page.getByRole("combobox", { name: "Location filter" });
    await location.click();
    const locationOption = page.getByRole("option").filter({ hasNotText: "All locations" }).first();
    const locationLabel = (await locationOption.textContent())?.trim() ?? "";
    await locationOption.click();
    await expect(page).toHaveURL(/\?location=/);

    await page.getByRole("link", { name: "Suppliers" }).click();
    await expect(page).toHaveURL(/\/dashboard\/suppliers$/);
    await expect(page.getByRole("heading", { name: "Suppliers", level: 1 })).toBeVisible();
    await page.goBack();
    await expect(location).toContainText(locationLabel);

    const stockRow = page.locator("tbody tr").first();
    const viewStock = stockRow.getByRole("button", { name: "View stock details" });
    const urlBeforeView = page.url();
    await viewStock.click();
    const details = page.getByRole("dialog", { name: "View stock details" });
    await expect(details).toBeVisible();
    await expect(details).toContainText("Quantity");
    await expect(details).toContainText("WAC / g");
    await expect(details).toContainText("Stock Value");
    expect(page.url()).toBe(urlBeforeView);

    await page.keyboard.press("Escape");
    await expect(details).toBeHidden();
    await expect(viewStock).toBeFocused();
    await expect(location).toContainText(locationLabel);
  });

  test("goods receipt pickers search labels and dirty navigation is guarded", async ({ page }) => {
    await loginAs(page, "inventory", /\/dashboard(?:\/inventory)?$/);
    await page.goto("/dashboard/inventory/new-goods-receipt");

    // The workflow starts empty; the form lives in the shared dialog.
    await page.getByRole("button", { name: "Add New Line" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });
    await expect(form).toBeVisible();

    const supplier = form.getByRole("combobox", { name: "Supplier dropdown" });
    await supplier.click();
    await supplier.fill("Cairo");
    const supplierOption = page.locator('[data-slot="combobox-content"]:visible [data-slot="combobox-item"]');
    await expect(supplierOption).toHaveText("Cairo Spice House");
    await expect(supplierOption).toHaveCount(1);
    await supplierOption.click();

    const sku = form.getByRole("combobox", { name: "SKU dropdown" }).first();
    await sku.click();
    await sku.fill("sanitizer");
    const skuOption = page
      .locator('[data-slot="combobox-content"]:visible [data-slot="combobox-item"]')
      .filter({ hasText: "CONS-SANITIZER" });
    await expect(skuOption).toHaveCount(1);
    await skuOption.click();

    // Commit a valid line so the draft becomes dirty.
    await form.getByRole("spinbutton", { name: "Quantity in grams" }).fill("100");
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

  test("approval and recipe table actions open accessible in-context details", async ({ page }) => {
    await loginAs(page, generalManagerUsername, /\/dashboard$/);

    await page.goto("/dashboard#approval-workspace");
    const approvalTrigger = page.getByRole("button", { name: /^View / }).first();
    const approvalUrl = page.url();
    await approvalTrigger.click();
    const approvalDialog = page.getByRole("dialog", { name: "Record details" });
    await expect(approvalDialog).toBeVisible();
    await expect(approvalDialog.getByText("Reference", { exact: true })).toBeAttached();
    expect(page.url()).toBe(approvalUrl);
    await page.keyboard.press("Escape");
    await expect(approvalTrigger).toBeFocused();

    await page.goto("/dashboard/production/recipes");
    const recipeRow = page.locator("tbody tr").filter({ hasText: "Beef Kofta" }).first();
    const recipeTrigger = recipeRow.getByRole("button", { name: "View" });
    const recipeUrl = page.url();
    await recipeTrigger.click();
    await expect(page.getByRole("dialog", { name: "View" })).toBeVisible();
    expect(page.url()).toBe(recipeUrl);
    await page.keyboard.press("Escape");
    await expect(recipeTrigger).toBeFocused();
  });

  test("production batch table actions open a resumable in-context workflow", async ({ page }) => {
    await loginAs(page, generalManagerUsername, /\/dashboard$/);
    await page.goto("/dashboard/production/batches");

    const batchRow = page.locator("tbody tr").filter({ hasText: "In progress" }).first();
    await expect(batchRow).toBeVisible();
    const resume = batchRow.getByRole("button", { name: "Resume" });
    const batchUrl = page.url();
    await resume.click();
    await expect(page.getByRole("dialog", { name: "Resume Production Batch" })).toBeVisible();
    expect(page.url()).toBe(batchUrl);
    await page.keyboard.press("Escape");
    await expect(resume).toBeFocused();
  });
});
