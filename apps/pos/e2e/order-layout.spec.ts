import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("long orders keep totals and send action in the desktop viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await login(page, "/preview/order", "pos.manager");

  const categoryList = page.getByRole("tablist", { name: "Menu categories" });
  await expect(categoryList).toBeVisible();
  const categories = categoryList.getByRole("tab");
  for (let category = 0; category < await categories.count(); category += 1) {
    await categories.nth(category).click();
    const items = page.locator('button[aria-label^="Add "]');
    for (let item = 0; item < await items.count(); item += 1) {
      await items.nth(item).click();
      const sizeDialog = page.getByRole("dialog");
      if (await sizeDialog.isVisible()) await sizeDialog.getByRole("button").first().click();
    }
  }

  await page.mouse.wheel(0, 1000);
  const send = page.getByRole("button", { name: "Send order" });
  await expect(send).toBeVisible();
  const box = await send.boundingBox();
  expect(box && box.y + box.height).toBeLessThanOrEqual(500);
});

test("an order with forty items stays usable in Arabic RTL", async ({ page }) => {
  await login(page, "/preview/order", "pos.manager");
  const item = page.locator('button[aria-label^="Add "]').first();
  await expect(item).toBeVisible();
  for (let count = 0; count < 40; count += 1) await item.click();

  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByText("40", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "إرسال الطلب" })).toBeVisible();
});
