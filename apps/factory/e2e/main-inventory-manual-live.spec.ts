import { expect, test, type Page, type TestInfo } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

const manualRoutes = [
  { name: "dashboard", path: "/dashboard" },
  { name: "inventory", path: "/dashboard/inventory" },
  { name: "suppliers", path: "/dashboard/suppliers" },
  { name: "skus", path: "/dashboard/skus" },
  { name: "alerts", path: "/dashboard/inventory/alerts-monitoring" },
  { name: "finance-export", path: "/dashboard/inventory/documents-finance-status" },
  { name: "new-goods-receipt", path: "/dashboard/inventory/new-goods-receipt" },
  { name: "saved-goods-receipts", path: "/dashboard/inventory/goods-receipts" },
  { name: "kitchen-dispatch", path: "/dashboard/inventory/kitchen-dispatch-queue" },
  { name: "branch-distribution", path: "/dashboard/inventory/branch-direct-distribution-queue" },
  { name: "adjustments", path: "/dashboard/inventory/inventory-adjustment" },
  { name: "employee-consumption", path: "/dashboard/inventory/employee-consumption-record" },
  { name: "notifications", path: "/dashboard/notifications" },
  { name: "admin-audit", path: "/dashboard/admin/audit" },
] as const;

async function login(page: Page) {
  await page.goto("/login");
  await page.locator("#email").fill("inventory");
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function setLanguage(page: Page, language: "en" | "ar") {
  await page.context().addCookies([
    { name: "maharaja-language", value: language, url: "http://localhost:3000" },
  ]);
  await page.evaluate((value) => {
    window.localStorage.setItem("maharaja-language", value);
  }, language);
}

async function verifyManualRoutes(page: Page, testInfo: TestInfo, language: "en" | "ar") {
  const serverErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("response", (response) => {
    if (response.status() >= 500) {
      serverErrors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
    }
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  for (const route of manualRoutes) {
    await page.goto(route.path);
    await expect(page).toHaveURL(new RegExp(`${route.path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[?#]|$)`));
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Internal Server Error");
    await page.screenshot({
      path: testInfo.outputPath(`${language}-${route.name}.png`),
      fullPage: true,
    });
  }

  expect(serverErrors, "No manual route should return an HTTP 5xx response").toEqual([]);
  expect(pageErrors, "No manual route should raise an uncaught browser error").toEqual([]);
}

test.describe("Main Inventory manual live browser coverage", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("Inventory Manager navigation exposes every manual feature", async ({ page }) => {
    await login(page);

    const navigation = page.getByRole("navigation", { name: "Primary navigation" });
    for (const route of manualRoutes.filter((item) => item.name !== "admin-audit")) {
      await expect(navigation.locator(`a[href="${route.path}"]`).last()).toBeVisible();
    }
    await expect(navigation.locator('a[href="/dashboard/admin/audit"]')).toBeVisible();
  });

  test("Inventory Manager can export the filtered Main Inventory to Excel", async ({ page }) => {
    let exportBody: { titleEn: string; rows: string[][] } | null = null;
    await page.route("**/api/factory/reports/export/xlsx", async (route) => {
      exportBody = route.request().postDataJSON() as { titleEn: string; rows: string[][] };
      await route.fulfill({
        status: 200,
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        body: Buffer.from("mock-xlsx"),
      });
    });

    await login(page);
    await page.goto("/dashboard/inventory");
    const stockTable = page.getByRole("region", { name: "Current Stock" });
    const pageHeader = page.locator('[data-slot="page-header"]');
    await expect(stockTable).toBeVisible();
    await expect(pageHeader.getByRole("button", { name: "Export Excel" })).toBeVisible();
    await expect(stockTable.getByRole("button", { name: "Export Excel" })).toHaveCount(0);

    const firstSku = (await stockTable.locator("tbody tr").first().locator("td").first().innerText()).trim();
    await page.getByRole("searchbox", { name: "Search stock by SKU, item, or location" }).fill(firstSku);
    await expect
      .poll(async () => stockTable.locator("tbody tr").locator("td:first-child").allInnerTexts())
      .toEqual(expect.arrayContaining([firstSku]));
    await expect
      .poll(async () => new Set(await stockTable.locator("tbody tr").locator("td:first-child").allInnerTexts()).size)
      .toBe(1);

    const download = page.waitForEvent("download");
    await pageHeader.getByRole("button", { name: "Export Excel" }).click();
    expect((await download).suggestedFilename()).toBe("main-inventory.xlsx");
    expect(exportBody).not.toBeNull();
    expect(exportBody!.titleEn).toBe("Main Inventory");
    expect(exportBody!.rows.length).toBeGreaterThan(0);
    expect(exportBody!.rows.every((row) => row[0] === firstSku)).toBe(true);
  });

  test("Inventory Manager can create and retrieve supplier and SKU records", async ({ page }) => {
    const unique = Date.now().toString();
    const supplierName = `E2E Manual Supplier ${unique}`;
    const skuCode = `E2E-MANUAL-${unique}`;

    await login(page);
    await page.goto("/dashboard/suppliers");
    await page.getByRole("button", { name: "New Supplier" }).click();
    await page.locator("#sup-name").fill(supplierName);
    await page.locator("#sup-contact").fill("Inventory Manual Test");
    await page.locator("#sup-phone").fill("01000000000");
    await page.locator("#sup-email").fill(`inventory-e2e-${unique}@example.com`);
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("searchbox", { name: "Search suppliers" }).fill(supplierName);
    await expect(page.locator("tbody")).toContainText(supplierName);

    await page.goto("/dashboard/skus");
    await page.getByRole("button", { name: "New SKU" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator("#sku-code").fill(skuCode);
    await dialog.locator("#sku-uom").fill("g");
    await dialog.locator("#sku-name-en").fill(`E2E Manual Item ${unique}`);
    await dialog.locator("#sku-name-ar").fill(`صنف اختبار ${unique}`);
    await dialog.locator("#sku-class").click();
    await page.getByRole("option").first().click();
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole("searchbox", { name: "Search SKUs" }).fill(skuCode);
    await expect(page.locator("tbody")).toContainText(skuCode);
  });

  test("Inventory Manager can save and void a goods receipt", async ({ page }) => {
    await login(page);
    await page.goto("/dashboard/inventory/new-goods-receipt");
    await page.getByRole("button", { name: "Add New Line" }).click();

    const dialog = page.getByRole("dialog", { name: "Add New Line" });
    await dialog.locator('input[type="file"][aria-label="Invoice attachment upload"]').setInputFiles({
      name: "e2e-manual-invoice.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% Inventory manual browser test\n"),
    });

    const editor = dialog.locator('[data-slot="receipt-line-editor"]').first();
    const sku = editor.getByRole("combobox", { name: "SKU dropdown" });
    await sku.click();
    await sku.fill("sanitizer");
    await page.getByRole("option").first().click();
    await editor.getByRole("spinbutton", { name: "Quantity in grams" }).fill("10");
    await editor.getByRole("spinbutton", { name: "Unit price per gram" }).fill("0.5");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog).toHaveCount(0);

    const recordResponse = page.waitForResponse((response) =>
      response.request().method() === "POST"
      && new URL(response.url()).pathname === "/api/factory/goods-receipts",
    );
    await page.getByRole("button", { name: "Save Receipt" }).click();
    expect((await recordResponse).ok()).toBe(true);
    await expect(page).toHaveURL(/\/dashboard\/inventory\/goods-receipts\/saved\?id=/);
    await expect(page.getByRole("heading", { name: "Goods Receipt Result" })).toBeVisible();

    const voidResponse = page.waitForResponse((response) =>
      response.request().method() === "POST"
      && /\/api\/factory\/goods-receipts\/[^/]+\/void$/.test(new URL(response.url()).pathname),
    );
    await page.getByRole("button", { name: "Void Receipt" }).first().click();
    await page.getByRole("dialog", { name: "Void Receipt" }).getByRole("button", { name: "Void Receipt" }).click();
    expect((await voidResponse).ok()).toBe(true);
    await expect(page.getByText("Receipt voided", { exact: true })).toBeVisible();
  });

  test("Inventory Manager can submit adjustment and consumption requests for GM approval", async ({ page }) => {
    await login(page);
    await page.goto("/dashboard/inventory/inventory-adjustment");
    await page.locator('input[type="number"]').fill("1");
    await page.locator('input[type="file"]').setInputFiles({
      name: "e2e-adjustment-evidence.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Inventory manual browser test evidence"),
    });
    const adjustmentResponse = page.waitForResponse((response) =>
      response.request().method() === "POST"
      && new URL(response.url()).pathname === "/api/factory/inventory-adjustments",
    );
    await page.getByRole("button", { name: "Submit for GM Approval" }).click();
    expect((await adjustmentResponse).ok()).toBe(true);
    await expect(page).toHaveURL(/\/inventory-adjustment\/approval-status$/);
    await expect(page.getByText("Pending GM Approval", { exact: true }).first()).toBeVisible();

    await page.goto("/dashboard/inventory/employee-consumption-record");
    await page.getByRole("button", { name: "Add New Line" }).click();
    const dialog = page.getByRole("dialog", { name: "Add New Line" });
    await dialog.getByRole("spinbutton", { name: "Quantity in grams" }).fill("1");
    await dialog.getByRole("textbox", { name: "Notes / reason" }).fill("Inventory manual browser test");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog).toHaveCount(0);

    const consumptionResponse = page.waitForResponse((response) =>
      response.request().method() === "POST"
      && new URL(response.url()).pathname === "/api/factory/employee-consumptions",
    );
    await page.getByRole("button", { name: "Submit for GM Approval" }).click();
    expect((await consumptionResponse).ok()).toBe(true);
    await expect(page).toHaveURL(/\/employee-consumption-record\/approval-status$/);
    await expect(page.getByText("Pending GM Approval", { exact: true }).first()).toBeVisible();
  });

  test("Inventory Manager can load kitchen and branch FEFO pick-list previews", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard/inventory/kitchen-dispatch-queue");
    const kitchenHref = await page.locator('a[href*="/kitchen-dispatch-queue/record-dispatch?requestId="]').first().getAttribute("href");
    expect(kitchenHref).toBeTruthy();
    await page.goto(kitchenHref!);
    await page.getByRole("button", { name: "Load pick list" }).click();
    await expect(page.getByRole("heading", { name: /pick-list preview/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /FEFO batch breakdown/i })).toBeVisible();

    await page.goto("/dashboard/inventory/branch-direct-distribution-queue");
    const branchHref = await page.locator('a[href*="/branch-direct-distribution-queue/record-dispatch?requestId="]').first().getAttribute("href");
    expect(branchHref).toBeTruthy();
    await page.goto(branchHref!);
    await page.getByRole("button", { name: "Load pick-list" }).click();
    await expect(page.getByRole("heading", { name: /FEFO pick-list preview/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /FEFO batch breakdown/i })).toBeVisible();
  });

  for (const language of ["en", "ar"] as const) {
    test(`${language}: every manual page loads without runtime or server errors`, async ({ page }, testInfo) => {
      await login(page);
      await setLanguage(page, language);
      await verifyManualRoutes(page, testInfo, language);
      await expect(page.locator("html")).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
    });
  }
});
