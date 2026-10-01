import { expect, test } from "@playwright/test";
import { hasCredentials, login } from "./helpers";

test("shows normal inline validation without leaving login", async ({ page }) => {
  await page.goto("/login");

  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Email is required.")).toBeVisible();
  await expect(page.getByText("Password is required.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("publishes page errors globally and repositions them when direction changes", async ({
  page,
}) => {
  await page.route("**/api/identity/auth/login", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ message: "Authentication service unavailable" }),
    });
  });
  await page.goto("/login");
  await page.locator("#email:visible").fill("factory.user");
  await page.locator("#password:visible").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  const ltrStack = page.locator(
    "[data-sonner-toaster][data-y-position='top'][data-x-position='right']",
  );
  await expect(ltrStack.locator("[data-sonner-toast]")).toHaveCount(1);
  await expect(page.locator("main [data-slot='alert']")).toHaveCount(0);

  await page.getByRole("button", { name: "Toggle language" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const rtlStack = page.locator(
    "[data-sonner-toaster][data-y-position='top'][data-x-position='left']",
  );
  await expect(rtlStack.locator("[data-sonner-toast]")).toHaveCount(1);
  await rtlStack
    .getByRole("button", {
      name: "\u0625\u063a\u0644\u0627\u0642 \u0627\u0644\u0625\u0634\u0639\u0627\u0631",
    })
    .click();
  await expect(rtlStack.locator("[data-sonner-toast]")).toHaveCount(0);
});

test("logs in and lands on dashboard", async ({ page }) => {
  test.skip(!hasCredentials(), "Set FACTORY_E2E_USERNAME and FACTORY_E2E_PASSWORD.");

  await login(page);
  await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
});
