import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import { waitForMotionToSettle } from "./helpers";

const workspaceRoot = path.resolve(__dirname, "../../..");
const pagePath = "apps/factory/features/employee-consumption/ui/employee-consumption-page.tsx";
const dialogPath = "apps/factory/features/employee-consumption/ui/consumption-line-dialog.tsx";
const controllerPath = "apps/factory/features/employee-consumption/application/use-consumption-record.ts";
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

test.describe("Employee consumption workflow source contracts", () => {
  test("the page header carries no CTAs", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");
    const header = source.slice(source.indexOf("<PageHeader"), source.indexOf("{controller.submitted"));

    expect(header).not.toContain("actions=");
    expect(header).not.toContain("<Button");
    expect(header).not.toContain("employeeConsumption.cancel");
  });

  test("the workflow starts from an empty state with a single primary CTA", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    expect(source).toContain("<EmptyState");
    expect(source).toContain('data-testid="consumption-empty-state"');
    expect(source).toContain("employeeConsumption.addNewLine");
    expect(source).toContain("const hasLines = controller.lines.length > 0");
    expect(source).toContain("{!hasLines ? (");

    const controller = fs.readFileSync(path.join(workspaceRoot, controllerPath), "utf8");
    expect(controller).toContain("setLines([]);");
    expect(controller).not.toContain("setLines([newLine(");
  });

  test("the retired inline cards and validation panel are gone", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    expect(source).not.toContain("<SectionCard");
    expect(source).not.toContain("<ValidationPanel");
    expect(source).not.toContain("<SummaryGrid");
    expect(source).not.toContain("employeeConsumption.systemPreview");
    expect(source).not.toContain("employeeConsumption.consumptionForm");
  });

  test("the dialog is the shared Dialog with two labelled sections", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, dialogPath), "utf8");

    expect(source).toContain("<Dialog open={open}");
    expect(source).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    expect(source).not.toContain("<PopoverContent");

    expect(source).toContain('aria-labelledby="consumption-record-section"');
    expect(source).toContain('aria-labelledby="consumption-lines-section"');
    expect(source).toContain("employeeConsumption.recordInformation");
    expect(source).toContain("employeeConsumption.consumptionLines");

    // Lines are staged locally and committed on save, reusing shared rules.
    expect(source).toContain("controller.upsertLines(lines)");
    expect(source).toContain("detailConsumptionLines(lines, controller.lookups.skus)");
  });

  test("rows use the shared Dialog for Edit and the Alert Dialog for Delete", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    expect(source).toContain("actionCount={2}");
    expect(source).toContain("employeeConsumption.editConsumptionLine");
    expect(source).toContain("<ConsumptionLineDialog");
    expect(source).toContain("<DestructiveActionDialog");
    expect(source).toContain("controller.removeLine(deleteTarget.id)");
  });

  test("the lines table is paginated with the shared control", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");
    expect(source).toContain("usePagination(controller.details)");
    expect(source).toContain("<TablePagination");
  });

  test("new copy exists in both catalogues", () => {
    for (const locale of ["en", "ar"] as const) {
      const keys = Object.keys(
        JSON.parse(
          fs.readFileSync(path.join(workspaceRoot, `apps/factory/localization/${locale}.json`), "utf8"),
        ) as Record<string, string>,
      );
      for (const key of [
        "employeeConsumption.addNewLine",
        "employeeConsumption.editConsumptionLine",
        "employeeConsumption.noConsumptionLinesYet",
        "employeeConsumption.removeLineConfirm",
        "employeeConsumption.recordInformation",
      ]) {
        expect(keys, `${locale}: ${key}`).toContain(key);
      }
      for (const retired of [
        "employeeConsumption.consumptionForm",
        "employeeConsumption.lineTable",
        "employeeConsumption.systemPreview",
        "employeeConsumption.validationStates",
      ]) {
        expect(keys, `${locale}: ${retired}`).not.toContain(retired);
      }
    }
  });
});

async function openConsumption(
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
  await page.goto("/dashboard/inventory/employee-consumption-record");
  return page;
}

/** Sets the quantity on the nth staged line editor inside the open dialog. */
async function setQuantity(page: Page, index: number, quantity: string) {
  const editor = page.locator('[data-slot="consumption-line-editor"]').nth(index);
  await editor.getByRole("spinbutton", { name: "Quantity in grams" }).fill(quantity);
}

test.describe("Employee consumption workflow behaves end to end", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("empty state opens the dialog and saving reveals the table", async ({ browser }) => {
    const page = await openConsumption(browser);

    const empty = page.getByTestId("consumption-empty-state");
    await expect(empty).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);

    const url = page.url();
    await empty.getByRole("button", { name: "Add New Line" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });
    await expect(form).toBeVisible();
    expect(page.url()).toBe(url);

    // Two labelled sections.
    await expect(form.getByRole("heading", { name: "Record information" })).toBeVisible();
    await expect(form.getByRole("heading", { name: "Consumption lines" })).toBeVisible();

    // Multiple lines can be staged before saving.
    await setQuantity(page, 0, "500");
    await form.getByRole("button", { name: "Add line" }).click();
    await expect(page.locator('[data-slot="consumption-line-editor"]')).toHaveCount(2);
    await setQuantity(page, 1, "750");

    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByTestId("consumption-empty-state")).toHaveCount(0);
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(2);

    await page.context().close();
  });

  test("invalid lines are blocked and reported inside the dialog", async ({ browser }) => {
    const page = await openConsumption(browser);
    await page.getByRole("button", { name: "Add New Line" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });

    // Zero quantity fails the shared rule and keeps the dialog open.
    await setQuantity(page, 0, "0");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toBeVisible();
    await expect(page.getByTestId("consumption-empty-state")).toBeVisible();

    await page.context().close();
  });

  test("Edit prepopulates the row and saves without navigating", async ({ browser }) => {
    const page = await openConsumption(browser);
    await page.getByRole("button", { name: "Add New Line" }).click();
    let form = page.getByRole("dialog", { name: "Add New Line" });
    await setQuantity(page, 0, "500");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);

    const url = page.url();
    await page.getByRole("button", { name: "Edit consumption line" }).first().click();
    form = page.getByRole("dialog", { name: "Edit consumption line" });
    await expect(form).toBeVisible();

    const quantity = form.getByRole("spinbutton", { name: "Quantity in grams" });
    await expect(quantity).toHaveValue("500");
    await expect(page.locator('[data-slot="consumption-line-editor"]')).toHaveCount(1);

    await quantity.fill("900");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    expect(page.url()).toBe(url);
    await expect(page.locator("tbody")).toContainText("900");

    await page.context().close();
  });

  test("Delete confirms through the Alert Dialog and updates the table", async ({ browser }) => {
    const page = await openConsumption(browser);
    await page.getByRole("button", { name: "Add New Line" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });
    await setQuantity(page, 0, "500");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);

    await page.getByRole("button", { name: "Remove line" }).first().click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);

    await page.getByRole("button", { name: "Remove line" }).first().click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();

    await expect(page.getByTestId("consumption-empty-state")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);

    await page.context().close();
  });

  test("the dialog traps focus and restores it to the trigger", async ({ browser }) => {
    const page = await openConsumption(browser);
    const trigger = page.getByRole("button", { name: "Add New Line" });

    await trigger.focus();
    await page.keyboard.press("Enter");
    const form = page.getByRole("dialog", { name: "Add New Line" });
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
    test(`${language}: empty state and dialog render in the right direction`, async ({ browser }) => {
      const page = await openConsumption(browser, language);
      const empty = page.getByTestId("consumption-empty-state");
      await expect(empty).toBeVisible();
      await expect(empty).toHaveCSS("direction", language === "ar" ? "rtl" : "ltr");

      await injectAxe(page);
      await checkA11y(page, '[data-testid="consumption-empty-state"]', {
        axeOptions: {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        },
      });

      await empty.getByRole("button").click();
      const form = page.locator('[data-slot="dialog-content"]');
      await expect(form).toBeVisible();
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
      const page = await openConsumption(browser, "en", viewport);
      await expect(page.getByTestId("consumption-empty-state")).toBeVisible();

      await page.getByRole("button", { name: "Add New Line" }).click();
      const form = page.locator('[data-slot="dialog-content"]');
      await expect(form).toBeVisible();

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
