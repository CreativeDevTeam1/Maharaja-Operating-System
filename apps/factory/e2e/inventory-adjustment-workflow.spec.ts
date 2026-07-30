import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import { waitForMotionToSettle } from "./helpers";

const workspaceRoot = path.resolve(__dirname, "../../..");
const pagePath = "apps/factory/features/inventory-adjustment/ui/inventory-adjustment-page.tsx";
const dialogPath = "apps/factory/features/inventory-adjustment/ui/adjustment-line-dialog.tsx";
const controllerPath = "apps/factory/features/inventory-adjustment/application/use-adjustment-draft.ts";
const validationPath = "apps/factory/features/inventory-adjustment/domain/validation.ts";
const repositoryPath =
  "apps/factory/features/inventory-adjustment/infrastructure/api-inventory-adjustment-repository.ts";
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

test.describe("Inventory adjustment workflow source contracts", () => {
  test("matches the Employee Consumption header and empty-state entry pattern", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");
    const header = source.slice(source.indexOf("<PageHeader"), source.indexOf("{controller.submitted"));

    expect(header).not.toContain("actions=");
    expect(header).not.toContain("<Button");
    expect(source).toContain("<EmptyState");
    expect(source).toContain('data-testid="adjustment-empty-state"');
    expect(source).toContain("inventoryAdjustment.addNewAdjustment");
    expect(source).toContain("!controller.hasDraft ? (");
  });

  test("retires the inline form and summary-card implementation", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    expect(source).not.toContain("<SectionCard");
    expect(source).not.toContain("<SummaryGrid");
    expect(source).not.toContain("<SummaryItem");
    expect(source).not.toContain("<FormGrid");
    expect(source).not.toContain('actions={');
  });

  test("uses the shared dialog with the same two-section information architecture", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, dialogPath), "utf8");

    expect(source).toContain("<Dialog open={open}");
    expect(source).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    expect(source).toContain('aria-labelledby="adjustment-record-section"');
    expect(source).toContain('aria-labelledby="adjustment-lines-section"');
    expect(source).toContain("inventoryAdjustment.recordInformation");
    expect(source).toContain("inventoryAdjustment.adjustmentDetails");
    expect(source).toContain('className="min-h-20 w-full resize-none"');
    expect(source).toContain("controller.commitDraft(draft)");
    expect(source).toContain("validateAdjustment(draft, selectedSku, selectedBatch)");
  });

  test("uses the shared card, table, row actions, alert dialog, and pagination", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    expect(source).toContain("<CardHeaderLayout");
    expect(source).toContain("<DataTableScroll");
    expect(source).toContain("<TablePagination");
    expect(source).toContain("actionCount={2}");
    expect(source).toContain("inventoryAdjustment.editAdjustment");
    expect(source).toContain("<AdjustmentLineDialog");
    expect(source).toContain("<DestructiveActionDialog");
    expect(source).toContain("controller.removeDraft()");
  });

  test("keeps existing validation, permissions, and API payload rules intact", () => {
    const pageSource = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");
    const controllerSource = fs.readFileSync(path.join(workspaceRoot, controllerPath), "utf8");
    const validationSource = fs.readFileSync(path.join(workspaceRoot, validationPath), "utf8");
    const repositorySource = fs.readFileSync(path.join(workspaceRoot, repositoryPath), "utf8");

    expect(pageSource).toContain('check={{ allOf: ["adjustments.submit"] }}');
    expect(pageSource).toContain('can({ allOf: ["adjustments.submit"] })');
    expect(controllerSource).toContain("validation.hasErrors");
    expect(controllerSource).toContain("inventoryAdjustmentService.submit({");
    expect(validationSource).toContain("ADJUSTMENT_REASON_CODES.includes");
    expect(validationSource).toContain("const evidenceAttached = Boolean(draft.evidenceName)");
    expect(validationSource).toContain('batch.location === "Main Inventory"');
    expect(repositorySource).toContain("inventoryAdjustmentsApi.create({");
    expect(repositorySource).toContain("reasonCode: input.draft.reasonCode");
    expect(repositorySource).toContain("quantityG: input.quantity");
  });

  test("new workflow copy exists in both localization catalogues", () => {
    for (const locale of ["en", "ar"] as const) {
      const keys = Object.keys(
        JSON.parse(
          fs.readFileSync(path.join(workspaceRoot, `apps/factory/localization/${locale}.json`), "utf8"),
        ) as Record<string, string>,
      );
      for (const key of [
        "inventoryAdjustment.addNewAdjustment",
        "inventoryAdjustment.editAdjustment",
        "inventoryAdjustment.noAdjustmentYet",
        "inventoryAdjustment.removeAdjustmentConfirm",
        "inventoryAdjustment.recordInformation",
        "inventoryAdjustment.validationStatus",
      ]) {
        expect(keys, `${locale}: ${key}`).toContain(key);
      }
    }
  });
});

async function openAdjustment(
  browser: Browser,
  language: "en" | "ar" = "en",
  viewport = { width: 1440, height: 900 },
) {
  const context = await browser.newContext({ viewport });
  await context.addCookies([{ name: "maharaja-language", value: language, url: baseURL }]);
  const page = await context.newPage();
  await page.addInitScript((next) => window.localStorage.setItem("maharaja-language", next), language);
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.locator('button[type="submit"]:visible').click();
  await expect(page).toHaveURL(/\/dashboard\/inventory$/);
  await page.goto("/dashboard/inventory/inventory-adjustment");
  await expect(page.getByTestId("adjustment-empty-state")).toBeVisible();
  return page;
}

async function fillValidAdjustment(form: ReturnType<Page["getByRole"]>, quantity = "1") {
  await form.getByRole("spinbutton", { name: "Quantity in grams" }).fill(quantity);
  await form.locator('input[type="file"]').setInputFiles({
    name: "adjustment-evidence.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("inventory adjustment evidence"),
  });
}

test.describe("Inventory adjustment workflow behaves end to end", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("empty state opens the dialog and saving reveals the review table", async ({ browser }) => {
    const page = await openAdjustment(browser);
    const empty = page.getByTestId("adjustment-empty-state");
    await expect(page.getByRole("table")).toHaveCount(0);

    const url = page.url();
    await empty.getByRole("button", { name: "Add New Adjustment" }).click();
    const form = page.getByRole("dialog", { name: "Add New Adjustment" });
    await expect(form.getByRole("heading", { name: "Record information" })).toBeVisible();
    await expect(form.getByRole("heading", { name: "Adjustment Details" })).toBeVisible();
    expect(page.url()).toBe(url);

    await fillValidAdjustment(form);
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByTestId("adjustment-empty-state")).toHaveCount(0);
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(1);

    await page.context().close();
  });

  test("existing validation blocks invalid adjustments inside the dialog", async ({ browser }) => {
    const page = await openAdjustment(browser);
    await page.getByRole("button", { name: "Add New Adjustment" }).click();
    const form = page.getByRole("dialog", { name: "Add New Adjustment" });

    await form.getByRole("spinbutton", { name: "Quantity in grams" }).fill("0");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toBeVisible();
    await expect(form.getByText(/Quantity must be greater than zero/)).toBeVisible();
    await expect(form.getByText("Evidence is required before submission.", { exact: true })).toBeVisible();
    await expect(page.getByTestId("adjustment-empty-state")).toBeVisible();

    await page.context().close();
  });

  test("Edit stages changes without navigation and Delete uses confirmation", async ({ browser }) => {
    const page = await openAdjustment(browser);
    await page.getByRole("button", { name: "Add New Adjustment" }).click();
    let form = page.getByRole("dialog", { name: "Add New Adjustment" });
    await fillValidAdjustment(form, "1");
    await form.getByRole("button", { name: "Save", exact: true }).click();

    const url = page.url();
    await page.getByRole("button", { name: "Edit adjustment" }).click();
    form = page.getByRole("dialog", { name: "Edit adjustment" });
    const quantity = form.getByRole("spinbutton", { name: "Quantity in grams" });
    await expect(quantity).toHaveValue("1");
    await quantity.fill("2");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    expect(page.url()).toBe(url);
    await expect(page.locator("tbody")).toContainText("2");

    await page.getByRole("button", { name: "Remove adjustment" }).click();
    const confirm = page.getByRole("alertdialog");
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);

    await page.getByRole("button", { name: "Remove adjustment" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
    await expect(page.getByTestId("adjustment-empty-state")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);

    await page.context().close();
  });

  test("submits through the unchanged adjustment workflow", async ({ browser }) => {
    const page = await openAdjustment(browser);
    await page.getByRole("button", { name: "Add New Adjustment" }).click();
    const form = page.getByRole("dialog", { name: "Add New Adjustment" });
    await fillValidAdjustment(form);
    await form.getByRole("button", { name: "Save", exact: true }).click();

    const responsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().includes("/api/factory/inventory-adjustments"),
    );
    await page.getByRole("button", { name: "Submit for GM Approval" }).click();
    const response = await responsePromise;
    expect(response.status(), await response.text()).toBeLessThan(400);
    await expect(page).toHaveURL(/\/dashboard\/inventory\/inventory-adjustment\/approval-status$/);

    await page.context().close();
  });

  test("the dialog traps focus and restores it to the empty-state trigger", async ({ browser }) => {
    const page = await openAdjustment(browser);
    const trigger = page.getByRole("button", { name: "Add New Adjustment" });

    await trigger.focus();
    await page.keyboard.press("Enter");
    const form = page.getByRole("dialog", { name: "Add New Adjustment" });
    await expect(form).toBeVisible();

    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press("Tab");
      const inside = await form.evaluate((element) => element.contains(document.activeElement));
      expect(inside).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(form).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await page.context().close();
  });

  for (const language of ["en", "ar"] as const) {
    test(`${language}: empty state and dialog are accessible in the correct direction`, async ({ browser }) => {
      const page = await openAdjustment(browser, language);
      const empty = page.getByTestId("adjustment-empty-state");
      await expect(empty).toHaveCSS("direction", language === "ar" ? "rtl" : "ltr");

      await injectAxe(page);
      await checkA11y(page, '[data-testid="adjustment-empty-state"]', {
        axeOptions: {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        },
      });

      await empty.getByRole("button").click();
      const form = page.locator('[data-slot="dialog-content"]');
      await expect(form).toHaveCSS("direction", language === "ar" ? "rtl" : "ltr");
      await waitForMotionToSettle(form);
      await checkA11y(page, '[data-slot="dialog-content"]', {
        detailedReport: true,
        detailedReportOptions: { html: true },
        axeOptions: {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        },
      });

      await page.context().close();
    });
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    test(`layout stays overflow-safe at ${viewport.width}px`, async ({ browser }) => {
      const page = await openAdjustment(browser, "en", viewport);
      await page.getByRole("button", { name: "Add New Adjustment" }).click();
      const form = page.locator('[data-slot="dialog-content"]');
      const box = await form.boundingBox();

      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(box!.height).toBeLessThanOrEqual(viewport.height);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);

      await page.context().close();
    });
  }
});
