import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

const skuRows = Array.from({ length: 23 }, (_, index) => ({
  id: `sku-${index + 1}`,
  code: `SKU-${String(index + 1).padStart(4, "0")}`,
  nameEn: `Stable SKU ${index + 1}`,
  nameAr: `صنف ثابت ${index + 1}`,
  classification: index % 2 === 0 ? "Distribution" : "Production",
  unitOfMeasure: "g",
  supplierId: null,
  supplierName: null,
  isActive: true,
  createdAtUtc: "2026-01-01T00:00:00Z",
  updatedAtUtc: "2026-01-01T00:00:00Z",
}));

async function loginAsInventory(page: Page) {
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function cardGeometry(page: Page) {
  return page.evaluate(() => {
    const table = document.querySelector<HTMLElement>("[data-slot='table-container']")!;
    const card = table.closest<HTMLElement>("[data-slot='card']")!;
    const pagination = card.querySelector<HTMLElement>("[data-slot='data-table-pagination']")!;
    const tableRect = table.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const paginationRect = pagination.getBoundingClientRect();
    return {
      cardHeight: cardRect.height,
      cardTop: cardRect.top + window.scrollY,
      tableHeight: tableRect.height,
      tableTop: tableRect.top + window.scrollY,
      paginationTop: paginationRect.top + window.scrollY,
    };
  });
}

function expectStable(actual: Awaited<ReturnType<typeof cardGeometry>>, expected: Awaited<ReturnType<typeof cardGeometry>>) {
  expect(actual.cardHeight).toBeCloseTo(expected.cardHeight, 0);
  expect(actual.cardTop).toBeCloseTo(expected.cardTop, 0);
  expect(actual.tableHeight).toBeCloseTo(expected.tableHeight, 0);
  expect(actual.tableTop).toBeCloseTo(expected.tableTop, 0);
  expect(actual.paginationTop).toBeCloseTo(expected.paginationTop, 0);
}

test.describe("Factory fixed table-card integration", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("shared print control isolates the selected table and cleans up after printing", async ({ page }) => {
    await page.route("**/api/factory/skus**", (route) => {
      const url = new URL(route.request().url());
      return route.fulfill({ json: url.pathname.endsWith("/classifications") ? ["Distribution", "Production"] : skuRows });
    });
    await page.route("**/api/factory/suppliers**", (route) => route.fulfill({ json: [] }));
    await page.addInitScript(() => {
      window.print = () => {
        document.documentElement.dataset.printCalled = "true";
      };
    });

    await loginAsInventory(page);
    await page.goto("/dashboard/skus");
    await expect(page.getByText("SKU-0001", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Print table" }).click();

    await expect(page.locator("html")).toHaveAttribute("data-print-called", "true");
    await expect(page.locator("body")).toHaveClass(/printing-data-table/);
    await expect(page.locator("[data-print-table-target]")).toHaveCount(1);
    await expect(page.locator("[data-print-table-target]")).toHaveAttribute("data-print-title", "SKUs");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-print-table-target]")).toBeVisible();
    await expect(page.locator("[data-print-table-toolbar]")).toBeHidden();
    await expect(page.locator("[data-print-table-target] [data-slot='table-container']")).toHaveCSS("overflow", "visible");
    await page.emulateMedia({ media: "screen" });

    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator("body")).not.toHaveClass(/printing-data-table/);
    await expect(page.locator("[data-print-table-target]")).toHaveCount(0);
  });

  test("loading, pagination, last page, filtering, page size, automatic synchronization errors, and recovery never resize the SKU table card", async ({ page }) => {
    let failSkuList = false;
    let delaySkuList = true;

    await page.route("**/api/factory/skus**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/classifications")) {
        await route.fulfill({ json: ["Distribution", "Production", "DistributionProduction"] });
        return;
      }
      if (failSkuList) {
        await route.fulfill({ status: 500, json: { message: "SKU refresh failed" } });
        return;
      }
      if (delaySkuList) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        delaySkuList = false;
      }
      await route.fulfill({
        json: url.searchParams.get("isActive") === "false" ? [] : skuRows,
      });
    });
    await page.route("**/api/factory/suppliers**", (route) => route.fulfill({ json: [] }));

    await loginAsInventory(page);
    await page.goto("/dashboard/skus");
    await expect(page.getByRole("heading", { name: "SKUs", level: 2 })).toBeVisible();

    await expect(page.getByText("Loading rows", { exact: true })).toBeVisible();
    const loading = await cardGeometry(page);
    expect(loading.tableHeight).toBe(512);

    await expect(page.getByText("SKU-0001", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /reload|refresh/i })).toHaveCount(0);
    const ready = await cardGeometry(page);
    expectStable(ready, loading);

    const nextPage = page.getByRole("button", { name: "Go to next page" });
    await nextPage.click();
    expectStable(await cardGeometry(page), ready);
    await nextPage.click();
    await expect(page.getByText("SKU-0023", { exact: true })).toBeVisible();
    expectStable(await cardGeometry(page), ready);

    await page.getByRole("combobox", { name: "Rows per page" }).click();
    await page.getByRole("option", { name: "25", exact: true }).click();
    await expect(page.getByText("Showing 1–23 of 23", { exact: true })).toBeVisible();
    expectStable(await cardGeometry(page), ready);

    const statusFilter = page.getByRole("combobox", { name: "Status filter" });
    await statusFilter.click();
    await page.getByRole("option", { name: "Inactive only", exact: true }).click();
    await expect(page.getByText("No SKUs found", { exact: true })).toBeVisible();
    expectStable(await cardGeometry(page), ready);
    await statusFilter.click();
    await page.getByRole("option", { name: "Active only", exact: true }).click();
    await expect(page.getByText("SKU-0001", { exact: true })).toBeVisible();
    expectStable(await cardGeometry(page), ready);

    failSkuList = true;
    await statusFilter.click();
    await page.getByRole("option", { name: "All statuses" }).click();
    await expect(page.getByText("SKU refresh failed", { exact: true })).toBeVisible();
    expectStable(await cardGeometry(page), ready);

    failSkuList = false;
    await statusFilter.click();
    await page.getByRole("option", { name: "Active only", exact: true }).click();
    await expect(page.getByText("SKU-0001", { exact: true })).toBeVisible();
    expectStable(await cardGeometry(page), ready);
  });

  test("Factory table viewport remains fixed, overflow-safe, and direction-neutral at supported breakpoints", async ({ page }) => {
    await page.route("**/api/factory/skus**", (route) => {
      const url = new URL(route.request().url());
      return route.fulfill({ json: url.pathname.endsWith("/classifications") ? ["Distribution", "Production"] : skuRows });
    });
    await page.route("**/api/factory/suppliers**", (route) => route.fulfill({ json: [] }));
    await loginAsInventory(page);

    for (const direction of ["ltr", "rtl"] as const) {
      await page.evaluate((nextDirection) => {
        const language = nextDirection === "rtl" ? "ar" : "en";
        window.localStorage.setItem("maharaja-language", language);
        document.cookie = `maharaja-language=${language}; path=/; max-age=31536000; samesite=lax`;
      }, direction);

      for (const viewport of [
        { width: 360, height: 800 },
        { width: 768, height: 1024 },
        { width: 1024, height: 768 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto("/dashboard/skus");
        await expect(page.locator("html")).toHaveAttribute("dir", direction);
        await expect(page.locator("[data-slot='table-container']")).toBeVisible();
        await expect.poll(async () => (await cardGeometry(page)).tableHeight).toBe(512);
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
          .toBeLessThanOrEqual(1);
      }
    }
  });
});
