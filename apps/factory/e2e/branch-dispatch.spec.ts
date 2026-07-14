import { expect, test } from "@playwright/test";
import { e2e, hasCredentials, login } from "./helpers";

test.describe("branch direct dispatch", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!hasCredentials(), "Set FACTORY_E2E_USERNAME and FACTORY_E2E_PASSWORD.");
    test.skip(!e2e.branchRequestId, "Set FACTORY_E2E_BRANCH_REQUEST_ID to a dispatchable branch request.");

    await login(page);
  });

  test("loads FEFO preview from request id and dispatches through branch endpoint", async ({ page }) => {
    const dispatchRequest = page.waitForResponse((response) => {
      return response.request().method() === "POST" && response.url().includes(`/api/factory/branch-requests/${e2e.branchRequestId}/dispatch`);
    });

    await page.goto(`/dashboard/inventory/branch-direct-distribution-queue/record-dispatch?requestId=${e2e.branchRequestId}`);

    await expect(page.getByRole("heading", { name: /record branch dispatch/i })).toBeVisible();
    await expect(page.getByText(e2e.branchRequestId)).toBeVisible();
    await expect(page.getByText(/FEFO pick-list preview/i)).toBeVisible();
    await expect(page.getByText(/FEFO batch breakdown/i)).toBeVisible();

    await page.getByRole("button", { name: /confirm dispatch/i }).click();

    const response = await dispatchRequest;
    expect(response.ok()).toBeTruthy();

    await expect(page).toHaveURL(new RegExp(`/dashboard/inventory/branch-direct-distribution-queue/dispatch-result\\?requestId=${e2e.branchRequestId}`));
    await expect(page.getByText("DISPATCHED", { exact: true })).toBeVisible();
  });
});
