import { expect, test } from "@playwright/test";
import { hasCredentials, login } from "./helpers";

test("shows normal inline validation without leaving login", async ({ page }) => {
  await page.goto("/login");

  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Email is required.")).toBeVisible();
  await expect(page.getByText("Password is required.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("logs in and lands on dashboard", async ({ page }) => {
  test.skip(!hasCredentials(), "Set FACTORY_E2E_USERNAME and FACTORY_E2E_PASSWORD.");

  await login(page);
  await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
});
