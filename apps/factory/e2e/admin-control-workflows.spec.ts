import { expect, test } from "@playwright/test";
import { hasCredentials, login } from "./helpers";

test.describe("admin control workflows", () => {
  test.describe.configure({ mode: "serial" });

  test.skip(!hasCredentials(), "Set FACTORY_E2E_USERNAME and FACTORY_E2E_PASSWORD.");

  test("shows GM approvals from submitted operational records", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard#approval-workspace");

    await expect(page.getByRole("heading", { name: /operations dashboard/i })).toBeVisible();
    const approvalQueue = page.getByRole("region", { name: "Approval Queue", exact: true });
    await expect(approvalQueue).toBeVisible();
    await expect(approvalQueue.getByText(/Inventory Adjustment/i).first()).toBeVisible();
    const approve = approvalQueue.getByRole("button", { name: /^Approve /i }).first();
    const partial = approvalQueue.getByRole("button", { name: /^Partially approve /i }).first();
    const reject = approvalQueue.getByRole("button", { name: /^Reject /i }).first();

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
    await expect(page.getByRole("button", { name: /^Export CSV$/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^Export Excel$/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /mark.*paid|reconcile|edit accounting/i })).toHaveCount(0);
  });

  test("allows dead-letter payload inspection", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard/admin/dead-letters");

    await expect(page.getByRole("heading", { name: /dead-letter queue/i })).toBeVisible();
    const viewButton = page.getByRole("button", { name: /^View$/i }).first();
    const row = viewButton.locator("xpath=ancestor::tr");
    const queueName = (await row.locator("td").nth(0).innerText()).trim();
    const record = (await row.locator("td").nth(1).innerText()).trim();
    const pageHeightBefore = await page.evaluate(() => document.documentElement.scrollHeight);
    const urlBeforeView = page.url();
    const triggerBounds = await viewButton.boundingBox();

    await viewButton.click();
    const details = page.getByRole("dialog", { name: /dead-letter detail/i });
    await expect(details).toBeVisible();
    await expect(details).toHaveAttribute("data-view-details-dialog", "");
    await expect(details).toHaveAttribute("dir", "ltr");
    const detailsBounds = await details.boundingBox();
    const viewport = page.viewportSize();
    expect(triggerBounds).not.toBeNull();
    expect(detailsBounds).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(detailsBounds!.x).toBeGreaterThanOrEqual(0);
    expect(detailsBounds!.y).toBeGreaterThanOrEqual(0);
    expect(detailsBounds!.x + detailsBounds!.width).toBeLessThanOrEqual(viewport!.width);
    expect(detailsBounds!.y + detailsBounds!.height).toBeLessThanOrEqual(viewport!.height);
    expect(Math.abs(
      detailsBounds!.x + detailsBounds!.width -
      (triggerBounds!.x + triggerBounds!.width),
    )).toBeLessThanOrEqual(24);
    expect(Math.min(
      Math.abs(detailsBounds!.y - (triggerBounds!.y + triggerBounds!.height)),
      Math.abs(detailsBounds!.y + detailsBounds!.height - triggerBounds!.y),
    )).toBeLessThanOrEqual(24);
    expect(page.url()).toBe(urlBeforeView);
    await expect(details.getByText(/Message ID/i)).toBeVisible();
    await expect(details.getByText(/Queue name/i)).toBeVisible();
    await expect(details.getByText(/Error reason/i)).toBeVisible();
    await expect(details.getByText(/Failure timestamp/i)).toBeVisible();
    await expect(details.getByText(/Retry count/i)).toBeVisible();
    await expect(details.getByText(/Processing status/i)).toBeVisible();
    await expect(details.getByText(/Payload summary/i)).toBeVisible();
    await expect(details).toContainText(queueName);
    await expect(details).toContainText(record.split(" / ")[1] ?? record);
    await expect(page.locator('[data-slot="card"]').filter({ hasText: "Payload JSON" })).toHaveCount(0);
    await expect(details.locator("[data-detail-card-item]")).toHaveCount(12);
    await expect(details.locator("[data-detail-card]")).toHaveCount(13);
    const detailCardStyles = await details.locator("[data-detail-card]").evaluateAll((cards) => cards.map((card) => {
      const style = getComputedStyle(card);
      return { backgroundColor: style.backgroundColor, borderRadius: style.borderRadius };
    }));
    expect(detailCardStyles.every((style) => style.backgroundColor !== "rgb(0, 0, 0)")).toBe(true);
    expect(new Set(detailCardStyles.map((style) => style.borderRadius)).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(pageHeightBefore);

    await page.keyboard.press("Escape");
    await expect(details).toBeHidden();
    await expect(viewButton).toBeFocused();

    await viewButton.click();
    await page.mouse.click(4, 4);
    await expect(details).toBeHidden();

    await viewButton.click();
    await details.getByRole("button", { name: /Close details/i }).click();
    await expect(details).toBeHidden();
    await expect(viewButton).toBeFocused();

    await page.evaluate(() => {
      document.cookie = "maharaja-language=ar; path=/";
    });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("button", { name: "عرض", exact: true }).first().click();
    const rtlDetails = page.getByRole("dialog", { name: "تفاصيل الرسالة المتعثرة" });
    await expect(rtlDetails).toHaveAttribute("dir", "rtl");
    const rtlBounds = await rtlDetails.boundingBox();
    expect(rtlBounds).not.toBeNull();
    expect(rtlBounds!.x).toBeGreaterThanOrEqual(0);
    expect(rtlBounds!.x + rtlBounds!.width).toBeLessThanOrEqual(360);
    const mobileGridColumns = await rtlDetails.locator('[data-slot="details-dialog-grid"]').first().evaluate((grid) => (
      getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length
    ));
    expect(mobileGridColumns).toBe(1);
    await expect(page.getByRole("button", { name: /Retry|إعادة المحاولة/i })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(rtlDetails).toBeHidden();
    await expect(page.getByRole("button", { name: /Retry|إعادة المحاولة/i }).first()).toBeVisible();
  });

  test("shows admin audit events without dashboard KPIs", async ({ page }) => {
    await login(page);
    const dashboardRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.endsWith("/api/factory/admin/dashboard")) dashboardRequests.push(request.url());
    });

    await page.goto("/dashboard/admin/audit");

    await expect(page.getByRole("heading", { name: /admin audit/i })).toBeVisible();
    await expect(page.getByText(/Inventory value/i)).toHaveCount(0);
    await expect(page.getByText(/Current stock/i)).toHaveCount(0);
    await expect(page.getByText(/Pending approvals/i)).toHaveCount(0);
    await expect(page.getByText(/Audit Log/i)).toBeVisible();
    expect(dashboardRequests).toEqual([]);
  });
});
