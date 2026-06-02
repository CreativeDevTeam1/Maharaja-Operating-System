import { expect, type Page } from "@playwright/test";

export const e2e = {
  username: process.env.FACTORY_E2E_USERNAME ?? "",
  password: process.env.FACTORY_E2E_PASSWORD ?? "",
  branchRequestId: process.env.FACTORY_E2E_BRANCH_REQUEST_ID ?? "",
  kitchenRequestId: process.env.FACTORY_E2E_KITCHEN_REQUEST_ID ?? "",
};

export function hasCredentials() {
  return Boolean(e2e.username && e2e.password);
}

export async function login(page: Page) {
  if (!hasCredentials()) {
    throw new Error("Set FACTORY_E2E_USERNAME and FACTORY_E2E_PASSWORD to run authenticated E2E tests.");
  }

  await page.goto("/login");
  await page.getByLabel("Email").fill(e2e.username);
  await page.getByLabel("Password").fill(e2e.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
}
