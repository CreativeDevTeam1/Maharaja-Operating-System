import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import { waitForMotionToSettle } from "./helpers";

const workspaceRoot = path.resolve(__dirname, "../../..");
const pagePath = "apps/factory/features/goods-receipts/ui/new-goods-receipt-page.tsx";
const dialogPath = "apps/factory/features/goods-receipts/ui/receipt-line-dialog.tsx";
const controllerPath = "apps/factory/features/goods-receipts/application/use-receipt-draft.ts";
const typesPath = "apps/factory/features/goods-receipts/domain/types.ts";
const apiDtoPath = "packages/api/src/factory/dto.ts";
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

test.describe("Goods receipt workflow source contracts", () => {
  test("the page header carries no CTAs", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");
    const header = source.slice(source.indexOf("<PageHeader"), source.indexOf("{controller.validated"));

    expect(header).not.toContain("actions=");
    expect(header).not.toContain("<Button");
    expect(header).not.toContain("goodsReceipts.cancel");
    expect(header).not.toContain("goodsReceipts.saveReceipt");
  });

  test("the workflow starts from an empty state with a single primary CTA", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    expect(source).toContain("<EmptyState");
    expect(source).toContain('data-testid="receipt-empty-state"');
    expect(source).toContain("goodsReceipts.addNewLine");
    expect(source).toContain("goodsReceipts.addNewReceipt");
    // The empty state is swapped for the table once lines exist.
    expect(source).toContain("const hasLines = controller.draft.lines.length > 0");
    expect(source).toContain("{!hasLines ? (");

    // The draft itself starts with no lines.
    const controller = fs.readFileSync(path.join(workspaceRoot, controllerPath), "utf8");
    expect(controller).not.toContain("seedLines");
    expect(controller).toContain("lines: [],");
  });

  test("the retired inline cards are gone", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    // No inline supplier/cost-preview/save-result sections remain on the page.
    expect(source).not.toContain("<SectionCard");
    expect(source).not.toContain("goodsReceipts.costStockPreview");
    expect(source).not.toContain("goodsReceipts.saveResult");
    expect(source).not.toContain("goodsReceipts.validateLines");
    expect(source).not.toContain("<FormGrid");
  });

  test("the dialog is the shared Dialog with two labelled sections", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, dialogPath), "utf8");

    expect(source).toContain("<Dialog open={open}");
    expect(source).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    expect(source).not.toContain("<PopoverContent");

    // Section 1 — supplier & invoice; section 2 — receipt lines.
    expect(source).toContain('aria-labelledby="receipt-supplier-section"');
    expect(source).toContain('aria-labelledby="receipt-lines-section"');
    expect(source).toContain("goodsReceipts.supplierInvoice");
    expect(source).toContain("goodsReceipts.receiptLines");

    // Lines are staged locally and committed on save.
    expect(source).toContain("controller.upsertLines(lines)");
    // Existing validation is reused, not re-derived.
    expect(source).toContain("detailLines(lines, controller.lookups.skus)");
    expect(source).not.toContain("Number.isFinite");
  });

  test("payment, due date, and tax belong to each SKU line", () => {
    const dialog = fs.readFileSync(path.join(workspaceRoot, dialogPath), "utf8");
    const types = fs.readFileSync(path.join(workspaceRoot, typesPath), "utf8");
    const dto = fs.readFileSync(path.join(workspaceRoot, apiDtoPath), "utf8");

    const lineEditor = dialog.slice(dialog.indexOf('data-slot="receipt-line-editor"'));
    expect(lineEditor).toContain("goodsReceipts.paymentType");
    expect(lineEditor).toContain("goodsReceipts.paymentTerms");
    expect(lineEditor).toContain("goodsReceipts.dueDate");
    expect(lineEditor).toContain("goodsReceipts.taxTreatment");
    expect(lineEditor).toContain("goodsReceipts.taxRate");

    const receiptLine = types.slice(types.indexOf("export type ReceiptLineInput"), types.indexOf("export type ReceiptAttachment"));
    for (const field of ["paymentType", "paymentTerms", "dueDate", "taxTreatment", "taxRate"]) {
      expect(receiptLine).toContain(field);
    }

    const requestLine = dto.slice(dto.indexOf("export type GoodsReceiptLineRequest"), dto.indexOf("export type GoodsReceiptResponse"));
    for (const field of ["paymentType", "paymentTerms", "dueDate", "taxTreatment", "taxRate"]) {
      expect(requestLine).toContain(field);
    }
  });

  test("a valid last line opens the next SKU card with Enter", () => {
    const dialog = fs.readFileSync(path.join(workspaceRoot, dialogPath), "utf8");

    expect(dialog).toContain("addNextLineOnEnter");
    expect(dialog).toContain('event.key !== "Enter"');
    expect(dialog).toContain("errors.length > 0");
    expect(dialog).toContain("isEnterToAddTarget");
    expect(dialog).toContain("HTMLButtonElement");
    expect(dialog).toContain("canAddNextLine");
    expect(dialog).toContain("addBlankLineAndFocusSku");
    expect(dialog).toContain("[...current, blankReceiptLine()]");
    expect(dialog).not.toContain("goodsReceipts.addLine");
  });

  test("rows use the shared Dialog for Edit and the Alert Dialog for Delete", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");

    expect(source).toContain("actionCount={2}");
    expect(source).toContain("goodsReceipts.editReceiptLine");
    expect(source).toContain("<ReceiptLineDialog");
    // Delete confirms through the shared AlertDialog-based abstraction.
    expect(source).toContain("<DestructiveActionDialog");
    expect(source).toContain("controller.removeLine(deleteTarget.id)");

    const destructive = fs.readFileSync(
      path.join(workspaceRoot, "packages/ui/src/components/destructive-action-dialog.tsx"),
      "utf8",
    );
    expect(destructive).toContain("AlertDialogContent");
  });

  test("the lines table is paginated with the shared control", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, pagePath), "utf8");
    expect(source).toContain("usePagination(controller.details)");
    expect(source).toContain("<TablePagination");
    expect(source).toContain("onPageSizeChange={pagination.setPageSize}");
  });

  test("new copy exists in both catalogues", () => {
    for (const locale of ["en", "ar"] as const) {
      const keys = Object.keys(
        JSON.parse(
          fs.readFileSync(path.join(workspaceRoot, `apps/factory/localization/${locale}.json`), "utf8"),
        ) as Record<string, string>,
      );
      for (const key of [
        "goodsReceipts.addNewLine",
        "goodsReceipts.addNewReceipt",
        "goodsReceipts.editReceiptLine",
        "goodsReceipts.noReceiptLinesYet",
        "goodsReceipts.removeLineConfirm",
        "goodsReceipts.paymentType",
        "goodsReceipts.taxTreatment",
        "goodsReceipts.taxRate",
        "goodsReceipts.dueDateRequiredForCredit",
      ]) {
        expect(keys, `${locale}: ${key}`).toContain(key);
      }
      for (const retired of [
        "goodsReceipts.validateLines",
        "goodsReceipts.costStockPreview",
        "goodsReceipts.saveResult",
      ]) {
        expect(keys, `${locale}: ${retired}`).not.toContain(retired);
      }
    }
  });
});

async function openReceipt(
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
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
  await page.goto("/dashboard/inventory/new-goods-receipt");
  return page;
}

/** Fills the nth staged line editor inside the open dialog. */
async function fillLine(page: Page, index: number, sku: string, quantity: string, totalCost: string) {
  const editor = page.locator('[data-slot="receipt-line-editor"]').nth(index);
  const picker = editor.getByRole("combobox", { name: "SKU dropdown" });
  await picker.click();
  await picker.fill(sku);
  await page
    .locator('[data-slot="combobox-content"]:visible [data-slot="combobox-item"]')
    .first()
    .click();
  await editor.getByRole("spinbutton", { name: /Quantity \((kg|L)\)/ }).fill(quantity);
  await editor.getByRole("spinbutton", { name: "Line total" }).fill(totalCost);
}

test.describe("Goods receipt workflow behaves end to end", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("empty state opens the dialog and saving reveals the table", async ({ browser }) => {
    const page = await openReceipt(browser);

    // Part 2 — empty workspace with a single primary CTA.
    const empty = page.getByTestId("receipt-empty-state");
    await expect(empty).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    const addNew = empty.getByRole("button", { name: "Add New Receipt" });
    await expect(addNew).toBeVisible();

    // Part 3 — the shared dialog, two sections, no navigation.
    const url = page.url();
    await addNew.click();
    const form = page.getByRole("dialog", { name: "Add New Line" });
    await expect(form).toBeVisible();
    expect(page.url()).toBe(url);
    await expect(form.getByRole("heading", { name: "Supplier & Invoice" })).toBeVisible();
    await expect(form.getByRole("heading", { name: "Receipt lines" })).toBeVisible();

    // Multiple lines can be staged before saving.
    await fillLine(page, 0, "sanitizer", "1", "500");
    await page.locator('[data-slot="receipt-line-editor"]').first()
      .getByRole("spinbutton", { name: "Line total" }).press("Enter");
    await expect(page.locator('[data-slot="receipt-line-editor"]')).toHaveCount(2);
    await fillLine(page, 1, "sanitizer", "2", "500");

    // Part 4 — save closes the dialog and replaces the empty state.
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByTestId("receipt-empty-state")).toHaveCount(0);
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(2);

    await page.context().close();
  });

  test("invalid lines are blocked and reported inside the dialog", async ({ browser }) => {
    const page = await openReceipt(browser);
    await page.getByRole("button", { name: "Add New Receipt" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });

    // Saving an incomplete line keeps the dialog open and surfaces the error.
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toBeVisible();
    await expect(form.getByText(/SKU required|Quantity must be greater than zero/)).toBeVisible();
    await expect(page.getByTestId("receipt-empty-state")).toBeVisible();

    await page.context().close();
  });

  test("Edit prepopulates the row and saves without navigating", async ({ browser }) => {
    const page = await openReceipt(browser);
    await page.getByRole("button", { name: "Add New Receipt" }).click();
    let form = page.getByRole("dialog", { name: "Add New Line" });
    await fillLine(page, 0, "sanitizer", "1", "500");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);

    const url = page.url();
    await page.getByRole("button", { name: "Edit receipt line" }).first().click();
    form = page.getByRole("dialog", { name: "Edit receipt line" });
    await expect(form).toBeVisible();

    // Prepopulated with the selected row, and only that row is editable.
    const quantity = form.getByRole("spinbutton", { name: /Quantity \((kg|L)\)/ });
    await expect(quantity).toHaveValue("1");
    await expect(page.locator('[data-slot="receipt-line-editor"]')).toHaveCount(1);

    await quantity.fill("4.321");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    expect(page.url()).toBe(url);
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody")).toContainText("4,321");

    await page.context().close();
  });

  test("Delete confirms through the Alert Dialog and updates the table", async ({ browser }) => {
    const page = await openReceipt(browser);
    await page.getByRole("button", { name: "Add New Receipt" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });
    await fillLine(page, 0, "sanitizer", "1", "500");
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);

    await page.getByRole("button", { name: "Remove line" }).first().click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toBeVisible();

    // Cancelling leaves the row in place.
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);

    await page.getByRole("button", { name: "Remove line" }).first().click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();

    // The last row removed falls back to the empty state, without a reload.
    await expect(page.getByTestId("receipt-empty-state")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);

    await page.context().close();
  });

  test("the dialog traps focus and restores it to the trigger", async ({ browser }) => {
    const page = await openReceipt(browser);
    const trigger = page.getByRole("button", { name: "Add New Receipt" });

    await trigger.focus();
    await expect(trigger).toBeFocused();
    await trigger.press("Enter");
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
      const page = await openReceipt(browser, language);
      const empty = page.getByTestId("receipt-empty-state");
      await expect(empty).toBeVisible();
      await expect(empty).toHaveCSS("direction", language === "ar" ? "rtl" : "ltr");

      await injectAxe(page);
      await checkA11y(page, '[data-testid="receipt-empty-state"]', {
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
      const page = await openReceipt(browser, "en", viewport);
      await expect(page.getByTestId("receipt-empty-state")).toBeVisible();

      await page.getByRole("button", { name: "Add New Receipt" }).click();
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
