import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("signing out protects preview pages from back navigation", async ({ page }) => {
  await login(page, "/preview", "pos.manager");
  await page.goto("/preview/menu");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/login\?next=%2Fpreview$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});
