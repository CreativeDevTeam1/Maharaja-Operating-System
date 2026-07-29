import fs from "node:fs";
import { expect, test } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

test.describe("Inventory Excel export permissions", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the seeded role accounts.");

  test("Kitchen Manager downloads a real Kitchen Stock workbook", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#email").fill("kitchen@maharaja.local");
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard\/kitchen(?:\/|$)/);

    await page.goto("/dashboard/kitchen/stock");
    const exportButton = page.getByRole("button", { name: "Export Excel" });
    await expect(exportButton).toBeEnabled();

    const download = page.waitForEvent("download");
    await exportButton.click();
    const workbook = await download;
    expect(workbook.suggestedFilename()).toBe("kitchen-stock.xlsx");
    const workbookPath = await workbook.path();
    expect(workbookPath).not.toBeNull();
    expect(fs.statSync(workbookPath!).size).toBeGreaterThan(0);
    expect(fs.readFileSync(workbookPath!).subarray(0, 2).toString("hex")).toBe("504b");
  });
});
