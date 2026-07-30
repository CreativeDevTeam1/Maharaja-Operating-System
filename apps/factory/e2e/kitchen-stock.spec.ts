import { expect, test, type Locator, type Page } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

const locations = [
  {
    id: "kitchen-main",
    code: "KITCHEN-MAIN",
    nameEn: "Main Kitchen",
    nameAr: "المطبخ الرئيسي",
    type: "Kitchen",
    isActive: true,
    isDefault: true,
    address: null,
  },
  {
    id: "kitchen-spices",
    code: "KITCHEN-SPICES",
    nameEn: "Spices Kitchen",
    nameAr: "مطبخ التوابل",
    type: "Kitchen",
    isActive: true,
    isDefault: false,
    address: null,
  },
];

function futureDate(days: number) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return value.toISOString();
}

function stockRow(
  skuCode: string,
  locationId: string,
  quantityG: number,
  expiryDays: number | null = 30,
) {
  return {
    skuId: skuCode.toLowerCase(),
    skuCode,
    skuNameEn: `${skuCode} ingredient`,
    locationId,
    locationCode: locations.find((location) => location.id === locationId)?.code ?? locationId,
    quantityG,
    currentWacPerG: 0.02,
    stockValue: quantityG * 0.02,
    earliestExpiry: expiryDays === null ? null : futureDate(expiryDays),
  };
}

const rowsByLocation = new Map([
  [
    "kitchen-main",
    [
      stockRow("MK-IN", "kitchen-main", 5000),
      stockRow("MK-LOW", "kitchen-main", 500),
      stockRow("MK-OUT", "kitchen-main", 0, null),
      stockRow("MK-EXPIRY", "kitchen-main", 2500, 3),
    ],
  ],
  [
    "kitchen-spices",
    [
      stockRow("SP-IN", "kitchen-spices", 4000),
      stockRow("SP-LOW", "kitchen-spices", 200),
    ],
  ],
]);

async function loginAsGeneralManager(page: Page) {
  await page.goto("/login");
  await page.locator("#email").fill("gm");
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
}

async function mockKitchenStock(page: Page) {
  await page.route("**/api/factory/locations?**", (route) => route.fulfill({ json: locations }));
  await page.route("**/api/factory/inventory/current-stock?**", (route) => {
    const locationId = new URL(route.request().url()).searchParams.get("locationId") ?? "";
    return route.fulfill({ json: rowsByLocation.get(locationId) ?? [] });
  });
}

async function openKitchenStock(page: Page) {
  await mockKitchenStock(page);
  await page.goto("/dashboard/kitchen/stock");
  await expect(page.getByRole("heading", { name: "Current Kitchen Stock" })).toBeVisible();
}

async function chooseOption(trigger: Locator, label: string) {
  await trigger.click();
  await trigger.page().getByRole("option", { name: label, exact: true }).click();
}

function visibleStockRows(page: Page) {
  return page.locator("tbody tr[data-stock-status]");
}

async function expectNoPageHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth),
    )
    .toBeLessThanOrEqual(1);
}

test.describe("Kitchen Stock inventory management", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the General Manager account.");

  test.beforeEach(async ({ page }) => {
    await loginAsGeneralManager(page);
  });

  test("removes KPI cards and filters stock by kitchen and status independently and together", async ({ page }) => {
    await openKitchenStock(page);

    await expect(page.getByText("SKUs in kitchen", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Current Kitchen Stock" })).toBeVisible();
    await expect(visibleStockRows(page)).toHaveCount(6);

    const kitchenFilter = page.getByRole("combobox", { name: "Kitchen" });
    const statusFilter = page.getByRole("combobox", { name: "Status" });
    await expect(kitchenFilter).toHaveText("All Kitchens");
    await expect(statusFilter).toHaveText("All statuses");

    // Radix Select keeps focus on its trigger after a keyboard selection.
    await statusFilter.focus();
    await statusFilter.press("Enter");
    await expect(page.getByRole("option", { name: "Expiring Soon" })).toBeVisible();
    await page.keyboard.press("e");
    await page.keyboard.press("Enter");
    await expect(statusFilter).toBeFocused();
    await expect(statusFilter).toHaveText("Expiring Soon");
    await expect(visibleStockRows(page)).toHaveCount(1);
    await expect(page.getByText("MK-EXPIRY", { exact: true })).toBeVisible();

    await chooseOption(statusFilter, "Low Stock");
    await expect(visibleStockRows(page)).toHaveCount(2);
    await expect(page.getByText("MK-LOW", { exact: true })).toBeVisible();
    await expect(page.getByText("SP-LOW", { exact: true })).toBeVisible();

    await chooseOption(statusFilter, "Out of Stock");
    await expect(visibleStockRows(page)).toHaveCount(1);
    await expect(page.getByText("MK-OUT", { exact: true })).toBeVisible();

    await chooseOption(statusFilter, "In Stock");
    await expect(visibleStockRows(page)).toHaveCount(2);
    await expect(page.getByText("MK-IN", { exact: true })).toBeVisible();
    await expect(page.getByText("SP-IN", { exact: true })).toBeVisible();

    await chooseOption(statusFilter, "All statuses");
    await chooseOption(kitchenFilter, "Main Kitchen");
    await expect(visibleStockRows(page)).toHaveCount(4);
    await expect(page.getByText("SP-IN", { exact: true })).toHaveCount(0);

    await chooseOption(statusFilter, "Low Stock");
    await expect(visibleStockRows(page)).toHaveCount(1);
    await expect(page.getByText("MK-LOW", { exact: true })).toBeVisible();

    await chooseOption(kitchenFilter, "Spices Kitchen");
    await expect(visibleStockRows(page)).toHaveCount(1);
    await expect(page.getByText("SP-LOW", { exact: true })).toBeVisible();

    await chooseOption(statusFilter, "Out of Stock");
    await expect(visibleStockRows(page)).toHaveCount(0);
    await expect(page.getByText("No stock found in kitchen locations.", { exact: true })).toBeVisible();
  });

  test("exports only the filtered Kitchen Stock rows to Excel", async ({ page }) => {
    let exportBody: { titleEn: string; rows: string[][] } | null = null;
    await page.route("**/api/factory/reports/export/xlsx", async (route) => {
      exportBody = route.request().postDataJSON() as { titleEn: string; rows: string[][] };
      await route.fulfill({
        status: 200,
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        body: Buffer.from("mock-xlsx"),
      });
    });
    await openKitchenStock(page);

    await chooseOption(page.getByRole("combobox", { name: "Kitchen" }), "Spices Kitchen");
    await chooseOption(page.getByRole("combobox", { name: "Status" }), "Low Stock");
    const pageHeader = page.locator('[data-slot="page-header"]');
    await expect(pageHeader.getByRole("button", { name: "Export Excel" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Current Kitchen Stock" }).getByRole("button", { name: "Export Excel" })).toHaveCount(0);

    const download = page.waitForEvent("download");
    await pageHeader.getByRole("button", { name: "Export Excel" }).click();
    expect((await download).suggestedFilename()).toBe("kitchen-stock.xlsx");
    expect(exportBody).not.toBeNull();
    expect(exportBody!.titleEn).toBe("Kitchen Stock");
    expect(exportBody!.rows).toHaveLength(1);
    expect(exportBody!.rows[0]).toEqual(["SP-LOW", "SP-LOW ingredient", "Spices Kitchen", "200", "Low Stock"]);
  });

  test("keeps the card header responsive, direction-neutral, and WCAG AA accessible", async ({ page }) => {
    await mockKitchenStock(page);

    for (const direction of ["ltr", "rtl"] as const) {
      await page.evaluate((nextDirection) => {
        const language = nextDirection === "rtl" ? "ar" : "en";
        window.localStorage.setItem("maharaja-language", language);
        document.cookie = `maharaja-language=${language}; path=/; max-age=31536000; samesite=lax`;
      }, direction);

      for (const viewport of [
        { width: 360, height: 800 },
        { width: 768, height: 1024 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto("/dashboard/kitchen/stock");
        await expect(page.locator("html")).toHaveAttribute("dir", direction);
        const filters = page.locator("[data-slot='card-header-filters']");
        await expect(filters).toBeVisible();
        await expect(filters.locator("[data-slot='select-trigger']")).toHaveCount(2);
        await expectNoPageHorizontalOverflow(page);

        const controls = await filters.locator("[data-slot='select-trigger']").evaluateAll((elements) =>
          elements.map((element) => {
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom };
          }),
        );
        if (viewport.width < 480) {
          expect(controls[1]!.top).toBeGreaterThanOrEqual(controls[0]!.bottom);
        } else {
          expect(Math.abs(controls[0]!.top - controls[1]!.top)).toBeLessThanOrEqual(1);
        }

        if (viewport.width === 1440) {
          const horizontalOrder = await filters.evaluate((element) => {
            const card = element.closest("[data-slot='card']")!;
            const heading = card.querySelector("h2")!;
            return {
              filtersLeft: element.getBoundingClientRect().left,
              headingLeft: heading.getBoundingClientRect().left,
            };
          });
          if (direction === "ltr") {
            expect(horizontalOrder.headingLeft).toBeLessThan(horizontalOrder.filtersLeft);
          } else {
            expect(horizontalOrder.headingLeft).toBeGreaterThan(horizontalOrder.filtersLeft);
          }
        }
      }
    }

    await page.evaluate(() => {
      window.localStorage.setItem("maharaja-language", "en");
      document.cookie = "maharaja-language=en; path=/; max-age=31536000; samesite=lax";
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard/kitchen/stock");
    await injectAxe(page);
    await checkA11y(page, undefined, {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
      includedImpacts: ["serious", "critical"],
    });
  });

  test("preserves loading and error feedback without restoring KPI placeholders", async ({ page }) => {
    let releaseLocations = () => {};
    const locationsGate = new Promise<void>((resolve) => {
      releaseLocations = resolve;
    });
    await page.route("**/api/factory/locations?**", async (route) => {
      await locationsGate;
      await route.fulfill({ status: 500, json: { message: "Kitchen stock unavailable" } });
    });

    await page.goto("/dashboard/kitchen/stock");
    await expect(page.getByText("Loading metric", { exact: true })).toHaveCount(0);
    releaseLocations();
    await expect(page.getByText("Failed to load kitchen stock", { exact: true })).toBeVisible();
    await expect(page.locator("[data-slot='alert']")).toContainText(/Kitchen stock unavailable|request failed/i);
  });
});
