import { expect, test, type Page } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const generalManagerUsername = process.env.FACTORY_E2E_GM_USERNAME ?? "gm";

async function loginAsGeneralManager(page: Page) {
  await page.goto("/login");
  await page.locator("#email:visible").fill(generalManagerUsername);
  await page.locator("#password:visible").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function expectNoPageHorizontalOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(1);
}

test.describe("General Manager consolidated dashboard", () => {
  test.describe.configure({ mode: "serial" });
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the General Manager account.");

  test.beforeEach(async ({ page }) => {
    await loginAsGeneralManager(page);
  });

  test("keeps one Dashboard navigation entry and the complete approval workspace", async ({ page }) => {
    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(primaryNav.getByRole("link", { name: "Dashboard", exact: true })).toHaveCount(1);
    await expect(primaryNav.getByRole("link", { name: "General Manager", exact: true })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "Unified Approval Queue", exact: true })).toHaveCount(0);
    await expect(primaryNav.getByRole("link", { name: "GM Approval Queue", exact: true })).toBeVisible();
    await expect(primaryNav.getByRole("link", { name: "Executive Metrics", exact: true })).toBeVisible();

    await expect(page.getByRole("heading", { name: "Operations Dashboard" })).toBeVisible();
    const pageHeader = page.locator('[data-slot="page-header"]');
    const kpiSection = page.getByTestId("dashboard-kpi-section");
    const primaryAnalytics = page.getByTestId("dashboard-primary-analytics");
    await expect(kpiSection.locator(':scope > [data-slot="kpi-card"]')).toHaveCount(4);
    await expect(kpiSection.getByText("Pending approvals", { exact: true })).toBeVisible();
    await expect(kpiSection.getByText("SLA breaches", { exact: true })).toBeVisible();
    await expect(kpiSection.getByText("Discrepancies", { exact: true })).toBeVisible();
    await expect(kpiSection.getByText("Expiry alerts", { exact: true })).toBeVisible();
    await expect(page.getByTestId("operational-trend-chart")).toBeVisible();
    await expect(page.getByTestId("operational-performance-trend-card")).toBeVisible();
    await expect(page.getByTestId("operational-reporting-window")).toBeVisible();
    expect(await pageHeader.evaluate((element) => element.nextElementSibling?.getAttribute("data-testid")))
      .toBe("dashboard-kpi-section");
    expect(await kpiSection.evaluate((element) => element.nextElementSibling?.getAttribute("data-testid")))
      .toBe("dashboard-primary-analytics");
    await expect(primaryAnalytics).toBeVisible();

    await expect(page.getByRole("region", { name: "Approval Queue", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Operational Signals", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Executive Metrics", exact: true })).toHaveCount(0);
    await expect(page.getByText("Governance Controls", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Decision Panel", { exact: true })).toHaveCount(0);

    const sourceTable = page.getByRole("table", { name: "Operational performance source data" });
    await expect(sourceTable.getByRole("row")).toHaveCount(9);
    await page.getByTestId("operational-reporting-window").click();
    await page.getByRole("option", { name: "Last 4 weeks" }).click();
    await expect(sourceTable.getByRole("row")).toHaveCount(5);

    await expect(page.locator("#approval-workspace textarea")).toHaveCount(0);
    const reject = page.getByRole("region", { name: "Approval Queue", exact: true })
      .getByRole("button", { name: /^Reject / })
      .first();
    await expect(reject).toBeEnabled();
    await reject.click();
    await expect(page.getByRole("dialog").getByRole("textbox", { name: "Rejection reason" })).toBeVisible();
  });

  test("opens the exact approval record from a notification deep link", async ({ page }) => {
    await page.goto("/dashboard/general-manager/approvals");
    const viewButton = page.getByRole("button", { name: /^View / }).first();
    const recordId = (await viewButton.getAttribute("aria-label"))?.replace(/^View /, "");
    expect(recordId).toBeTruthy();

    await page.goto(`/dashboard/general-manager/approvals?approval=${encodeURIComponent(recordId!)}`);
    await expect(page.getByRole("dialog", { name: "Record details" })).toBeVisible();
  });

  test("loads Executive Metrics and keeps reporting windows local to each analytics card", async ({ page }) => {
    const dashboardResponse = page.waitForResponse((response) =>
      response.request().method() === "GET"
      && new URL(response.url()).pathname === "/api/factory/admin/dashboard"
      && response.ok(),
    );
    await page.getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "Executive Metrics", exact: true })
      .click();
    const dashboard = await (await dashboardResponse).json() as {
      analytics: {
        periods: Array<{ productionActualKg: number }>;
        inventoryByLocation: Array<{ location: string; locationAr: string }>;
      };
    };
    await expect(page).toHaveURL(/\/dashboard\/general-manager\/analytics$/);
    await expect(page.getByRole("heading", { name: "Executive Metrics" })).toBeVisible();
    expect(dashboard.analytics.periods).toHaveLength(12);
    expect(dashboard.analytics.inventoryByLocation.every((item) => item.location && item.locationAr)).toBe(true);

    for (const testId of [
      "operational-trend-chart",
      "production-chart",
      "inventory-chart",
      "approval-chart",
      "finance-chart",
      "performance-radar-chart",
      "orders-chart",
    ]) {
      await expect(page.getByTestId(testId)).toBeVisible();
    }

    for (const chartId of [
      "operational",
      "production",
      "finance",
      "orders",
    ]) {
      await expect(page.getByTestId(`${chartId}-reporting-window`)).toBeVisible();
    }

    const sourceTable = page.getByRole("table", { name: "Operational performance source data" });
    const productionTable = page.getByRole("table", { name: "Production output vs plan" });
    await expect(sourceTable.getByRole("row")).toHaveCount(9);
    await expect(productionTable.getByRole("row")).toHaveCount(9);
    await expect(productionTable.getByRole("row").last()).toContainText(
      String(dashboard.analytics.periods.at(-1)!.productionActualKg),
    );
    await page.getByTestId("operational-reporting-window").click();
    await page.getByRole("option", { name: "Last 4 weeks" }).click();
    await expect(sourceTable.getByRole("row")).toHaveCount(5);
    await expect(productionTable.getByRole("row")).toHaveCount(9);

    await page.getByTestId("production-reporting-window").click();
    await page.getByRole("option", { name: "Last 4 weeks" }).click();
    await expect(productionTable.getByRole("row")).toHaveCount(5);
    await expect(page.getByTestId("orders-chart")).toBeVisible();

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await expectNoPageHorizontalOverflow(page);
    }
  });

  test("preserves legacy links, keyboard discovery, responsive LTR, and responsive RTL", async ({ page }, testInfo) => {
    await page.goto("/dashboard/general-manager");
    await expect(page).toHaveURL(/\/dashboard$/);

    const reviewApprovals = page.getByRole("link", { name: "Review approvals" }).first();
    await reviewApprovals.focus();
    await expect(reviewApprovals).toBeFocused();
    await reviewApprovals.press("Enter");
    await expect(page).toHaveURL(/\/dashboard\/general-manager\/approvals$/);
    await expect(page.getByRole("heading", { name: "GM Approval Queue" })).toBeVisible();

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await expectNoPageHorizontalOverflow(page);
    }

    await testInfo.attach("dashboard-desktop-ltr", {
      body: await page.screenshot(),
      contentType: "image/png",
    });

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.evaluate(() => {
      window.localStorage.setItem("maharaja-language", "ar");
      document.cookie = "maharaja-language=ar; path=/; max-age=31536000; samesite=lax";
    });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("region", { name: "قائمة الموافقة" })).toBeVisible();
    await expectNoPageHorizontalOverflow(page);
    await testInfo.attach("dashboard-tablet-rtl", {
      body: await page.screenshot(),
      contentType: "image/png",
    });
  });

  test("has no detectable serious or critical WCAG AA violations", async ({ page }) => {
    await injectAxe(page);
    await checkA11y(page, undefined, {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
      includedImpacts: ["serious", "critical"],
      detailedReport: true,
      detailedReportOptions: { html: false },
    });
  });
});
