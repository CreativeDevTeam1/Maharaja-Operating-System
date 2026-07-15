import { expect, test } from "@playwright/test";
import { hasCredentials, login } from "./helpers";

test.describe("admin control workflows", () => {
  test.describe.configure({ mode: "serial" });

  test.skip(!hasCredentials(), "Set FACTORY_E2E_USERNAME and FACTORY_E2E_PASSWORD.");

  test("shows GM approvals from submitted operational records", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard/general-manager/approvals");

    await expect(page.getByRole("heading", { name: /gm approval queue/i })).toBeVisible();
    await expect(page.getByText(/Inventory Adjustment/i).first()).toBeVisible();
    const approve = page.getByRole("button", { name: /Approve/i }).first();
    const partial = page.getByRole("button", { name: /Partial/i }).first();
    const reject = page.getByRole("button", { name: /Reject/i }).first();

    await expect(approve).toBeVisible();
    await expect(partial).toBeVisible();
    await expect(reject).toBeVisible();

    for (const button of [approve, partial, reject]) {
      const box = await button.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("shows operational documents without accounting actions", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard/inventory/documents-finance-status");

    await expect(page.getByRole("heading", { name: /finance export status/i })).toBeVisible();
    await expect(page.getByText(/supplier invoice value/i)).toBeVisible();
    await expect(page.getByText(/finance export failures/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Export PDF$/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /mark.*paid|reconcile|edit accounting/i })).toHaveCount(0);
  });

  test("allows dead-letter payload inspection", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard/admin/dead-letters");

    await expect(page.getByRole("heading", { name: /dead-letter queue/i })).toBeVisible();
    await page.getByRole("button", { name: /View/i }).first().click();
    await expect(page.getByText(/Payload JSON/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Retry/i }).first()).toBeVisible();
  });

  test("shows admin dashboard and audit events", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard/admin/audit");

    await expect(page.getByRole("heading", { name: /admin dashboard/i })).toBeVisible();
    await expect(page.getByText(/Inventory value/i)).toBeVisible();
    await expect(page.getByText(/Current stock/i)).toBeVisible();
    await expect(page.getByText(/Pending approvals/i)).toBeVisible();
    await expect(page.getByText(/Audit Log/i)).toBeVisible();
  });
});
