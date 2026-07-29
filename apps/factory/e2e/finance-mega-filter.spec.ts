import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const workspaceRoot = path.resolve(__dirname, "../../..");
const financePagePath = "apps/factory/features/documents-finance/ui/documents-finance-page.tsx";
const megaFilterPath = "apps/factory/features/documents-finance/ui/finance-mega-filter.tsx";
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

test.describe("Finance page source contracts", () => {
  test("the page header offers CSV and Excel export actions", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, financePagePath), "utf8");
    const header = source.slice(source.indexOf("<PageHeader"), source.indexOf("{state.error ?"));

    expect(header).toContain('t("Export CSV"');
    expect(header).toContain('t("Export Excel"');
    expect(header).toContain("state.exportReportCsv()");
    expect(header).toContain("state.exportReportXlsx()");
    // The retired page-level actions are gone.
    expect(header).not.toContain("documentsFinance.exportPdf");
    expect(header).not.toContain("documentsFinance.exportExcel");
    expect(header).not.toContain("documentsFinance.backToInventory");
    expect(header).not.toContain('href="/dashboard/inventory"');
    expect(header.match(/<Button\b/g) ?? []).toHaveLength(2);
  });

  test("the page-level Filters card is gone", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, financePagePath), "utf8");

    // The standalone filters card had its own title and a 6-column filter row.
    expect(source).not.toContain('title={t("Filters"');
    expect(source).not.toContain("columns={6}");
    // Its fields no longer live on the page; they moved into the mega filter.
    expect(source).not.toContain("state.setSearchText");
    expect(source).not.toContain("state.setDateFrom");
    expect(source).not.toContain("state.setMinValue");
  });

  test("Purchase Invoices exposes three header controls ending in the mega filter", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, financePagePath), "utf8");
    const start = source.indexOf('title={t("documentsFinance.purchaseinvoices")}');
    const invoicesHeader = source.slice(start, source.indexOf("</CardHeaderFilters>", start));

    expect(start).toBeGreaterThan(-1);
    expect(invoicesHeader).toContain("columns={3}");
    // View + Finance export + More filters, in that order.
    expect(invoicesHeader).toContain("renderTabSelect()");
    expect(invoicesHeader).toContain("documentsFinance.financeExport");
    expect(invoicesHeader).toContain("<FinanceMegaFilter");
    expect(invoicesHeader.indexOf("documentsFinance.financeExport")).toBeLessThan(
      invoicesHeader.indexOf("<FinanceMegaFilter"),
    );

    // Type and Status are no longer standalone controls on this card.
    expect(invoicesHeader).not.toContain('aria-label={t("documentsFinance.type")}');
    expect(invoicesHeader).not.toContain('aria-label={t("documentsFinance.status")}');
    expect(invoicesHeader).not.toContain("state.setDocTypeFilter");
    expect(invoicesHeader).not.toContain("state.setStatusFilter");
  });

  test("every tab keeps access to the advanced filters", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, financePagePath), "utf8");
    // Removing the page-level card must not strip search/date/value from a tab.
    const headers = source.match(/<CardHeaderFilters\b/g) ?? [];
    const mounts = source.match(/<FinanceMegaFilter\b/g) ?? [];
    expect(mounts).toHaveLength(headers.length);
    expect(mounts.length).toBe(5);
  });

  test("the mega filter stages values and commits them on apply", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, megaFilterPath), "utf8");

    expect(source).toContain("<MegaFilter");
    expect(source).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    // Staged draft, committed through the existing state setters.
    expect(source).toContain("function apply()");
    expect(source).toContain("state.setSearchText(draft.searchText)");
    expect(source).toContain("state.resetFilters()");
    // Reuses the shared filtering contract rather than duplicating rules.
    expect(source).not.toContain("filter((row)");

    // Type/Status/Payment status appear only for the tab that lost them from
    // its header, so no dimension is offered twice.
    expect(source).toContain("isInvoices ?");
  });

  test("the shared mega filter is a Popover-based Design System component", () => {
    const source = fs.readFileSync(
      path.join(workspaceRoot, "packages/ui/src/components/mega-filter.tsx"),
      "utf8",
    );

    expect(source).toContain("function MegaFilter");
    expect(source).toContain("function MegaFilterSection");
    expect(source).toContain('from "#components/popover"');
    expect(source).toContain('data-slot="mega-filter-trigger"');
    expect(source).toContain('data-slot="mega-filter-actions"');
    expect(source).not.toMatch(/\b(?:pl|pr|ml|mr)-\d/);

    const barrel = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/index.ts"), "utf8");
    expect(barrel).toContain('export * from "./components/mega-filter";');
  });

  test("retired page copy is not left orphaned in either catalogue", () => {
    for (const locale of ["en", "ar"] as const) {
      const keys = Object.keys(
        JSON.parse(
          fs.readFileSync(path.join(workspaceRoot, `apps/factory/localization/${locale}.json`), "utf8"),
        ) as Record<string, string>,
      );

      for (const retired of ["documentsFinance.backToInventory", "documentsFinance.exportExcel"]) {
        expect(keys, `${locale}: ${retired}`).not.toContain(retired);
      }
      for (const kept of [
        "documentsFinance.moreFilters",
        "documentsFinance.applyFilters",
        "documentsFinance.resetFilters",
        "documentsFinance.dateRange",
        "documentsFinance.valueRange",
        "documentsFinance.invoiceDetails",
      ]) {
        expect(keys, `${locale}: ${kept}`).toContain(kept);
      }
    }
  });
});

async function openFinance(
  browser: Browser,
  language: "en" | "ar" = "en",
  viewport = { width: 1440, height: 900 },
) {
  const context = await browser.newContext({ viewport });
  await context.addCookies([{ name: "maharaja-language", value: language, url: baseURL }]);
  const page = await context.newPage();
  await page.addInitScript(
    (next) => window.localStorage.setItem("maharaja-language", next),
    language,
  );
  await page.goto("/login");
  await page.locator("#email").fill("inventory");
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/dashboard/inventory/documents-finance-status");
  await expect(page.getByRole("heading", { name: /finance export status/i })).toBeVisible();
  return page;
}

test.describe("Finance page behaves after the refactor", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("CSV and Excel exports are available, and the Filters card is gone", async ({ browser }) => {
    const page = await openFinance(browser);

    const header = page.locator('[data-slot="page-header"]');
    await expect(header.getByRole("button", { name: /^Export CSV$/i })).toBeVisible();
    await expect(header.getByRole("button", { name: /^Export Excel$/i })).toBeVisible();
    await expect(header.getByRole("button", { name: /^Export PDF$/i })).toHaveCount(0);
    await expect(header.getByRole("link", { name: /Back to Inventory/i })).toHaveCount(0);

    // No standalone Filters card between the KPIs and the table.
    await expect(page.getByRole("heading", { name: "Filters", exact: true })).toHaveCount(0);

    await page.context().close();
  });

  test("downloads the active report as CSV and Excel", async ({ browser }) => {
    const page = await openFinance(browser);
    const header = page.locator('[data-slot="page-header"]');

    const csvDownload = page.waitForEvent("download");
    await header.getByRole("button", { name: /^Export CSV$/i }).click();
    expect((await csvDownload).suggestedFilename()).toMatch(/\.csv$/i);

    await expect(header.getByRole("button", { name: /^Export Excel$/i })).toBeEnabled();
    const excelDownload = page.waitForEvent("download");
    await header.getByRole("button", { name: /^Export Excel$/i }).click();
    expect((await excelDownload).suggestedFilename()).toMatch(/\.xlsx$/i);

    await page.context().close();
  });

  test("the third header control opens the mega filter", async ({ browser }) => {
    const page = await openFinance(browser);

    const controls = page.locator('[data-slot="card-header-filters"]').first();
    await expect(controls.locator("button")).toHaveCount(3);

    const trigger = controls.locator('[data-slot="mega-filter-trigger"]');
    await expect(trigger).toBeVisible();
    // It is the last (third) control in the row.
    await expect(controls.locator("button").nth(2)).toHaveAttribute("data-slot", "mega-filter-trigger");

    await trigger.click();
    const panel = page.locator('[data-slot="mega-filter-content"]');
    await expect(panel).toBeVisible();

    // It opens downward from the trigger, never above it.
    await expect(panel).toHaveAttribute("data-side", "bottom");
    const [triggerBox, panelBox] = await Promise.all([trigger.boundingBox(), panel.boundingBox()]);
    expect(panelBox!.y).toBeGreaterThanOrEqual(triggerBox!.y + triggerBox!.height - 1);

    // Grouped sections, including the dimensions moved off the header.
    for (const section of ["Search", "Date range", "Value range", "Invoice details"]) {
      await expect(panel.getByRole("heading", { name: section })).toBeVisible();
    }
    await expect(panel.getByRole("combobox", { name: "Type" })).toBeVisible();
    await expect(panel.getByRole("combobox", { name: "Status" })).toBeVisible();

    await injectAxe(page);
    await checkA11y(page, '[data-slot="mega-filter-content"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
    });

    await page.context().close();
  });

  test("apply commits staged values and reset clears them", async ({ browser }) => {
    const page = await openFinance(browser);
    const trigger = page.locator('[data-slot="mega-filter-trigger"]');
    const summary = page.getByText(/Showing \d+ of \d+ invoices/);
    const before = await summary.textContent();

    await trigger.click();
    const panel = page.locator('[data-slot="mega-filter-content"]');
    await panel.getByLabel("Search (supplier, SKU, number)").fill("zzz-no-match");

    // Staged only — the table has not changed yet.
    expect(await summary.textContent()).toBe(before);

    await panel.getByRole("button", { name: "Apply filters" }).click();
    await expect(panel).toHaveCount(0);
    await expect(summary).toHaveText(/Showing 0 of \d+ invoices/);
    // The trigger advertises the active count.
    await expect(trigger).toHaveAttribute("data-active-count", "1");

    await trigger.click();
    await panel.getByRole("button", { name: "Reset filters" }).click();
    await expect(summary).toHaveText(before!);
    await expect(trigger).not.toHaveAttribute("data-active-count", /.+/);

    await page.context().close();
  });

  test("the mega filter is operable by keyboard and restores focus", async ({ browser }) => {
    const page = await openFinance(browser);
    const trigger = page.locator('[data-slot="mega-filter-trigger"]');

    await trigger.focus();
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    const panel = page.locator('[data-slot="mega-filter-content"]');
    await expect(panel).toBeVisible();

    // Tab reaches the staged fields inside the panel.
    await page.keyboard.press("Tab");
    const focusedInside = await panel.evaluate((element) => element.contains(document.activeElement));
    expect(focusedInside).toBe(true);

    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await page.context().close();
  });

  for (const language of ["en", "ar"] as const) {
    test(`${language}: the mega filter panel renders in the right direction and on screen`, async ({
      browser,
    }) => {
      const page = await openFinance(browser, language);
      await page.locator('[data-slot="mega-filter-trigger"]').click();

      const panel = page.locator('[data-slot="mega-filter-content"]');
      await expect(panel).toBeVisible();
      await expect(panel).toHaveCSS("direction", language === "ar" ? "rtl" : "ltr");

      const box = await panel.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(1440 + 1);

      await page.context().close();
    });
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    test(`the finance header stays overflow-safe at ${viewport.width}px`, async ({ browser }) => {
      const page = await openFinance(browser, "en", viewport);
      await expect(page.locator('[data-slot="mega-filter-trigger"]')).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);

      await page.context().close();
    });
  }
});
