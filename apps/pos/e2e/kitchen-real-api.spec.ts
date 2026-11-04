import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.describe.configure({ mode: "serial" });

test("printer setup and test print use the real API", async ({ page }) => {
  await login(page, "/preview/kitchen/printers", "pos.admin");
  await expect(page.getByText("Development Kitchen Printer").first()).toBeVisible();
  await page.getByRole("button", { name: "Test print" }).first().click();
  await expect(page.getByText(/Test page sent/)).toBeVisible();
});

test("the real queue, substitution approval and reprint permission flow work", async ({ page }) => {
  await login(page, "/preview/order?channel=takeaway", "pos.cashier");
  const addButtons = page.locator('button[aria-label^="Add "]');
  await addButtons.first().click();
  let dialog = page.getByRole("dialog");
  if (await dialog.isVisible()) await dialog.getByRole("button").filter({ hasText: "EGP" }).first().click();
  await addButtons.nth(1).click();
  dialog = page.getByRole("dialog");
  if (await dialog.isVisible()) await dialog.getByRole("button").filter({ hasText: "EGP" }).first().click();
  await page.getByRole("button", { name: "Send order" }).click();

  await page.goto("/preview/kitchen/tickets");
  await expect(page.getByText("Printed", { exact: true }).first()).toBeVisible();

  await page.goto("/preview/kitchen/unavailable");
  await page.getByRole("button", { name: "Can't make it" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Offer a substitute" }).click();
  await dialog.getByRole("combobox").click();
  await page.getByRole("option").first().click();
  await dialog.getByLabel("Manager username").fill("pos.manager");
  await dialog.getByLabel("Manager PIN").fill("1234");
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText(/Done. Logged/)).toBeVisible();

  await page.goto("/preview/kitchen/reprint");
  await expect(page.getByText(/can't reprint tickets/i)).toBeVisible();

  await page.getByRole("button", { name: /Sign out/ }).click();
  await login(page, "/preview/kitchen/reprint", "pos.manager");
  await page.getByRole("button", { name: "Reprint" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Reprint" }).click();
  await expect(page.getByText("COPY", { exact: true })).toBeVisible();
});
