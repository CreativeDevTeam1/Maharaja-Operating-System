import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import type { AlertRow } from "../features/alerts-monitoring/domain/types";
import { alertMetricLabel, alertText } from "../features/alerts-monitoring/ui/styles";

const workspaceRoot = path.resolve(__dirname, "../../..");
const alertsPagePath = "apps/factory/features/alerts-monitoring/ui/alerts-monitoring-page.tsx";
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

test.describe("Alerts filter source contracts", () => {
  test("localizes low-stock labels and explanations in Arabic", () => {
    const row = {
      category: "LOW_STOCK",
      sku: "Prepared beef · PREP-BEEF-001",
      skuAr: "لحم بقري مجهز · PREP-BEEF-001",
      location: "KITCHEN-MAIN",
      currentValue: "1,200 g",
      threshold: "5,000 g",
      message: "English message",
      triggerReason: "English reason",
      businessImpact: "English impact",
      affectedEntity: "English entity",
    } as AlertRow;

    expect(alertMetricLabel("Current stock", true)).toBe("المخزون الحالي");
    expect(alertMetricLabel("Reorder threshold", true)).toBe("حد إعادة الطلب");
    expect(alertText(row, "triggerReason", true)).toContain("لحم بقري مجهز");
    expect(alertText(row, "businessImpact", true)).toContain("عمليات الإنتاج أو التجهيز");
    expect(alertText(row, "message", true)).toContain("1,200 جم");
  });

  test("exposes only Location and Priority, inside the shared card header", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, alertsPagePath), "utf8");

    // The two surviving filters live in the header controls slot.
    expect(source).toContain("<CardHeaderFilters");
    expect(source).toContain("headerActions={");
    expect(source).toContain('aria-label={t("alertsMonitoring.locationFilter")}');
    expect(source).toContain('aria-label={t("alertsMonitoring.priorityFilter")}');

    // The retired filters are gone from the view entirely.
    expect(source).not.toContain("alertsMonitoring.statusFilter");
    expect(source).not.toContain("alertsMonitoring.readState");
    expect(source).not.toContain("alertsMonitoring.allAlerts");
    // No control may write to the retired dimensions. The neutral values are
    // still handed to the unchanged domain contract, so the literal names
    // remain — what must be gone is any way to change them.
    expect(source).not.toMatch(/patch\(\s*"status"/);
    expect(source).not.toMatch(/patch\(\s*"unreadOnly"/);
    expect(source).not.toMatch(/onValueChange=\{[^}]*unreadOnly/);

    // No page-specific filter layout survives; the body starts with the table.
    expect(source).not.toContain("<FilterBar");
    expect(source).not.toContain("FilterBar,");
  });

  test("retired filter copy is not left orphaned in either catalogue", () => {
    for (const locale of ["en", "ar"] as const) {
      // Catalogue keys are flat and contain dots, so compare against the key
      // list — `toHaveProperty` would read the dots as a nested path.
      const keys = Object.keys(
        JSON.parse(
          fs.readFileSync(path.join(workspaceRoot, `apps/factory/localization/${locale}.json`), "utf8"),
        ) as Record<string, string>,
      );

      for (const retired of [
        "alertsMonitoring.readState",
        "alertsMonitoring.readStateFilter",
        "alertsMonitoring.allAlerts",
        "alertsMonitoring.statusFilter",
        "alertsMonitoring.allStatuses",
        "alertsMonitoring.unreadOnly",
      ]) {
        expect(keys, `${locale}: ${retired}`).not.toContain(retired);
      }

      // The surviving filters keep their labels in both languages.
      for (const kept of [
        "alertsMonitoring.filters",
        "alertsMonitoring.location",
        "alertsMonitoring.locationFilter",
        "alertsMonitoring.priority",
        "alertsMonitoring.priorityFilter",
      ]) {
        expect(keys, `${locale}: ${kept}`).toContain(kept);
      }
    }
  });

  test("the page header carries no Back-to-Inventory navigation CTA", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, alertsPagePath), "utf8");

    expect(source).not.toContain("alertsMonitoring.backToInventory");
    expect(source).not.toContain('href="/dashboard/inventory"');
    // Only the contextual bulk action remains beside the title.
    expect(source).toContain("alertsMonitoring.markAllRead");
  });

  test("the two record actions are consolidated into one View Details Dialog", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, alertsPagePath), "utf8");

    // The split actions are gone.
    expect(source).not.toContain("alertsMonitoring.viewLinkedRecord");
    expect(source).not.toContain("Open alert workspace");
    expect(source).not.toContain("queue.openDetail");

    // Replaced by a single trigger into the shared record-View Dialog.
    expect(source).toContain("<AlertDetailsDialog");
    expect(source).toContain("alertsMonitoring.viewDetails");
    expect(source).toContain("actionCount={2}");
    expect(source).not.toContain("actionCount={3}");
  });

  test("the consolidated Dialog is built on the shared Design System Dialog", () => {
    const source = fs.readFileSync(
      path.join(workspaceRoot, "apps/factory/features/alerts-monitoring/ui/alert-details-dialog.tsx"),
      "utf8",
    );

    // Shared abstraction only — no page-specific modal.
    expect(source).toContain("<ViewDetailsDialog");
    expect(source).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    expect(source).not.toContain("<DialogContent");
    expect(source).not.toContain("<PopoverContent");
    // Logical properties only, so RTL needs no per-page overrides.
    expect(source).not.toMatch(/\b(?:pl|pr|ml|mr)-\d/);

    // Everything the two retired actions used to surface, in one place.
    for (const field of [
      "alertsMonitoring.linkedRecord",
      "alertsMonitoring.linkedModule",
      "alertsMonitoring.status",
      "alertsMonitoring.priority",
      "alertsMonitoring.location",
      "alertsMonitoring.triggerReason",
      "alertsMonitoring.businessImpact",
      "alertsMonitoring.createdTime",
    ]) {
      expect(source, field).toContain(field);
    }

    // Contextual actions reuse the existing domain rule and status transition.
    expect(source).toContain("canMarkResolved");
    expect(source).toContain("onStatusChange(row.alertId,");
  });

  test("the domain filter contract is unchanged", () => {
    const filters = fs.readFileSync(
      path.join(workspaceRoot, "apps/factory/features/alerts-monitoring/domain/filters.ts"),
      "utf8",
    );
    // Removing UI controls must not remove capability from the shared domain.
    expect(filters).toContain("filters.priority");
    expect(filters).toContain("filters.location");
    expect(filters).toContain("filters.status");
    expect(filters).toContain("filters.unreadOnly");
  });
});

/**
 * Low-stock alerts are derived from current stock: <=2500g is Critical,
 * <=5000g is High. These rows give two locations and both priorities.
 */
const stockRows = [
  {
    skuId: "sku-flour-0001",
    skuCode: "RAW-FLOUR",
    skuNameEn: "Flour Type 55",
    locationId: "loc-main",
    locationCode: "MAIN-STORE",
    quantityG: 1200,
    currentWacPerG: 0.04,
    stockValue: 48,
    earliestExpiry: "2026-09-01",
  },
  {
    skuId: "sku-sugar-0002",
    skuCode: "RAW-SUGAR",
    skuNameEn: "Caster Sugar",
    locationId: "loc-kitchen",
    locationCode: "KITCHEN-MAIN",
    quantityG: 4200,
    currentWacPerG: 0.03,
    stockValue: 126,
    earliestExpiry: "2026-10-01",
  },
];

async function stubAlerts(page: Page) {
  await page.route("**/api/factory/inventory/current-stock**", (route) =>
    route.fulfill({ json: stockRows }),
  );
  await page.route("**/api/factory/admin/dead-letters**", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/factory/notifications/recent**", (route) => route.fulfill({ json: [] }));
}

async function openAlerts(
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
  await stubAlerts(page);
  await page.goto("/login");
  await page.locator("#email").fill("inventory");
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/dashboard/inventory/alerts-monitoring");
  await expect(page.getByText("RAW-FLOUR", { exact: false }).first()).toBeVisible();
  return page;
}

test.describe("Alerts filters behave correctly in the card header", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("only Location and Priority are offered, and both narrow the table", async ({ browser }) => {
    const page = await openAlerts(browser);

    const header = page.locator('[data-layout="interactive"]').first();
    const filters = header.locator('[data-slot="card-header-filters"]');
    await expect(filters).toBeVisible();

    // Exactly two filter controls, and the retired ones are absent.
    await expect(filters.getByRole("combobox")).toHaveCount(2);
    await expect(page.getByRole("combobox", { name: "Status filter" })).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Read state filter" })).toHaveCount(0);
    await expect(page.getByText("Read state", { exact: true })).toHaveCount(0);

    const location = page.getByRole("combobox", { name: "Location filter" });
    const priority = page.getByRole("combobox", { name: "Priority filter" });
    await expect(location).toBeVisible();
    await expect(priority).toBeVisible();

    // Both alerts visible before filtering.
    await expect(page.getByText("RAW-FLOUR", { exact: false })).toHaveCount(1);
    await expect(page.getByText("RAW-SUGAR", { exact: false })).toHaveCount(1);

    // Location narrows to one row.
    await location.click();
    await page.getByRole("option", { name: "KITCHEN-MAIN" }).click();
    await expect(page.getByText("RAW-SUGAR", { exact: false })).toHaveCount(1);
    await expect(page.getByText("RAW-FLOUR", { exact: false })).toHaveCount(0);

    await location.click();
    await page.getByRole("option", { name: "All locations" }).click();
    await expect(page.getByText("RAW-FLOUR", { exact: false })).toHaveCount(1);

    // Priority narrows independently.
    await priority.click();
    await page.getByRole("option", { name: "Critical", exact: true }).click();
    await expect(page.getByText("RAW-FLOUR", { exact: false })).toHaveCount(1);
    await expect(page.getByText("RAW-SUGAR", { exact: false })).toHaveCount(0);

    await priority.click();
    await page.getByRole("option", { name: "All priorities" }).click();
    await expect(page.getByText("RAW-SUGAR", { exact: false })).toHaveCount(1);

    await page.context().close();
  });

  test("filters are operable by keyboard and keep focus on the trigger", async ({ browser }) => {
    const page = await openAlerts(browser);
    const priority = page.getByRole("combobox", { name: "Priority filter" });

    await priority.focus();
    await expect(priority).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(priority).toBeFocused();
    await expect(priority).toHaveAttribute("aria-expanded", "false");

    // Escape closes without committing a further change.
    const committed = await priority.textContent();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    expect(await priority.textContent()).toBe(committed);

    await page.context().close();
  });

  test("a single View details action opens the shared Dialog with everything in it", async ({
    browser,
  }) => {
    const page = await openAlerts(browser);

    // The retired actions are gone; two row actions remain.
    await expect(page.getByRole("button", { name: "View linked record" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open alert workspace" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Back to Inventory" })).toHaveCount(0);

    const trigger = page.getByRole("button", { name: "View details" }).first();
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute("data-view-details-trigger", "");

    const url = page.url();
    await trigger.click();

    // Exactly one dialog, and no navigation.
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveCount(1);
    await expect(dialog).toBeVisible();
    expect(page.url()).toBe(url);

    // Alert, linked record, and contextual metadata are all present.
    for (const label of [
      "Alert type",
      "Status",
      "Priority",
      "Location",
      "Trigger reason",
      "Business impact",
      "Linked record",
      "Linked module",
    ]) {
      await expect(dialog.getByText(label, { exact: true }).first()).toBeVisible();
    }
    await expect(dialog.getByText("MAIN-STORE", { exact: true }).first()).toBeVisible();

    // Contextual actions are offered inside the dialog.
    await expect(dialog.getByRole("button", { name: "Acknowledge" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Mark resolved" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Open linked record" })).toBeVisible();

    await page.context().close();
  });

  test("the details Dialog traps focus and restores it to the trigger", async ({ browser }) => {
    const page = await openAlerts(browser);
    const trigger = page.getByRole("button", { name: "View details" }).first();

    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Focus never escapes the modal.
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press("Tab");
      const inside = await dialog.evaluate((element) => element.contains(document.activeElement));
      expect(inside).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // The explicit close button also restores focus.
    await trigger.click();
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await page.context().close();
  });

  test("acknowledging from inside the Dialog reuses the queue status transition", async ({
    browser,
  }) => {
    const page = await openAlerts(browser);
    await page.getByRole("button", { name: "View details" }).first().click();

    const dialog = page.getByRole("dialog");
    const acknowledge = dialog.getByRole("button", { name: "Acknowledge" });
    await expect(acknowledge).toBeEnabled();
    await acknowledge.click();

    // The row status moves to Active, and the action becomes unavailable.
    await expect(acknowledge).toBeDisabled();
    await expect(dialog.getByText("Active", { exact: true }).first()).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.context().close();
  });

  for (const language of ["en", "ar"] as const) {
    test(`${language}: the details Dialog renders centered and in the right direction`, async ({
      browser,
    }) => {
      const page = await openAlerts(browser, language);
      await page.locator('[data-view-details-trigger]').first().click();

      const dialog = page.locator('[data-slot="dialog-content"]');
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveCSS("direction", language === "ar" ? "rtl" : "ltr");

      if (language === "ar") {
        await expect(dialog.getByText("المخزون الحالي", { exact: true }).first()).toBeVisible();
        await expect(dialog.getByText("حد إعادة الطلب", { exact: true }).first()).toBeVisible();
        await expect(dialog.getByText(/انخفض المخزون المتاح للصنف/)).toBeVisible();
        await expect(dialog.getByText(/قد تتوقف عمليات الإنتاج أو التجهيز/)).toBeVisible();
        await expect(dialog.getByText("Reorder threshold", { exact: true })).toHaveCount(0);
      }

      const geometry = await dialog.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return {
          centerX: rect.left + rect.width / 2,
          viewportWidth: window.innerWidth,
          left: rect.left,
          right: rect.right,
        };
      });
      expect(Math.abs(geometry.centerX - geometry.viewportWidth / 2)).toBeLessThanOrEqual(2);
      expect(geometry.left).toBeGreaterThanOrEqual(-1);
      expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth + 1);

      await injectAxe(page);
      await checkA11y(page, '[data-slot="dialog-content"]', {
        axeOptions: {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        },
        detailedReport: true,
        detailedReportOptions: { html: false },
      });

      await page.context().close();
    });
  }

  test("the alerts card header has no accessibility violations", async ({ browser }) => {
    const page = await openAlerts(browser);
    await injectAxe(page);
    await checkA11y(page, '[data-layout="interactive"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
      detailedReport: true,
      detailedReportOptions: { html: false },
    });
    await page.context().close();
  });

  for (const language of ["en", "ar"] as const) {
    test(`${language}: filters sit opposite the title and stay vertically centered`, async ({
      browser,
    }) => {
      const page = await openAlerts(browser, language);
      const header = page.locator('[data-layout="interactive"]').first();

      const geometry = await header.evaluate((element) => {
        const heading = element.querySelector<HTMLElement>('[data-slot="card-header-heading"]')!;
        const controls = element.querySelector<HTMLElement>('[data-slot="card-header-controls"]')!;
        const headingRect = heading.getBoundingClientRect();
        const controlsRect = controls.getBoundingClientRect();
        const headerRect = element.getBoundingClientRect();
        return {
          direction: getComputedStyle(element).direction,
          headingLeft: headingRect.left,
          headingRight: headingRect.right,
          headingCenterY: headingRect.top + headingRect.height / 2,
          controlsLeft: controlsRect.left,
          controlsRight: controlsRect.right,
          controlsCenterY: controlsRect.top + controlsRect.height / 2,
          headerLeft: headerRect.left,
          headerRight: headerRect.right,
        };
      });

      expect(geometry.direction).toBe(language === "ar" ? "rtl" : "ltr");
      // Vertically centered against the title on one header row.
      expect(Math.abs(geometry.headingCenterY - geometry.controlsCenterY)).toBeLessThan(3);
      // Opposite side of the title: end in LTR, start in RTL.
      if (language === "en") {
        expect(geometry.controlsLeft).toBeGreaterThan(geometry.headingLeft);
        expect(geometry.controlsRight).toBeLessThanOrEqual(geometry.headerRight + 1);
      } else {
        expect(geometry.controlsRight).toBeLessThan(geometry.headingRight);
        expect(geometry.controlsLeft).toBeGreaterThanOrEqual(geometry.headerLeft - 1);
      }

      await page.context().close();
    });
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    test(`header filters stay overflow-safe at ${viewport.width}px`, async ({ browser }) => {
      const page = await openAlerts(browser, "en", viewport);
      const filters = page.locator('[data-slot="card-header-filters"]');
      await expect(filters).toBeVisible();
      await expect(filters.getByRole("combobox")).toHaveCount(2);

      // Equal filter tracks, and no horizontal page overflow.
      const widths = await filters
        .locator('[data-slot="select-trigger"]')
        .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
      expect(Math.abs(widths[0]! - widths[1]!)).toBeLessThanOrEqual(1);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);

      await page.context().close();
    });
  }
});
