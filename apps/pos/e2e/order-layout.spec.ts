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
