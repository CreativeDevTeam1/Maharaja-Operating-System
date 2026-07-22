import { expect, test, type Page } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const session = {
  user: {
    id: "e2e-general-manager",
    name: "General Manager",
    email: "gm@maharaja.test",
    role: "general_manager",
    permissions: ["inventory.view", "adjustments.approve"],
  },
  issuedAt: "2026-07-22T00:00:00.000Z",
  expiresAt: "2036-07-22T00:00:00.000Z",
  tokens: {
    accessToken: "e2e_frontend_contract_token",
    tokenType: "Bearer",
    expiresAt: "2036-07-22T00:00:00.000Z",
  },
};

async function prepareAnalyticsFixture(page: Page, baseURL: string) {
  await page.context().addCookies([{
    name: "maharaja_auth_session",
    value: "e2e-frontend-contract",
    url: baseURL,
  }]);

  await page.addInitScript((authSession) => {
    const payload = JSON.stringify(authSession);
    window.localStorage.setItem("maharaja_auth_session_payload", payload);
    window.localStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
    window.sessionStorage.setItem("maharaja_auth_session_payload", payload);
    window.sessionStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
  }, session);

  await page.route("**/api/factory/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;

    if (pathname === "/api/factory/auth/me") {
      await route.fulfill({
        json: {
          id: session.user.id,
          username: session.user.name,
          roleId: "general-manager",
          role: "GeneralManager",
          permissions: session.user.permissions,
          kitchenLocationId: null,
        },
      });
      return;
    }

    if (pathname === "/api/factory/admin/approval-queue") {
      await route.fulfill({ json: { totalCount: 0, items: [] } });
      return;
    }

    if (pathname === "/api/factory/admin/dashboard") {
      await route.fulfill({
        json: {
          inventoryValue: 1482000,
          currentStockG: 420000,
          activeSkuCount: 42,
          lowStockSkuCount: 3,
          expiringBatchCount: 2,
          pendingApprovalCount: 0,
          discrepancyCount: 1,
          pendingFinancialOutboundCount: 1,
          approvalBreakdown: [],
        },
      });
      return;
    }

    await route.fulfill({ status: 503, json: { message: "Optional fixture endpoint" } });
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(1);
}

async function expectInteractiveTooltip(page: Page, testId: string) {
  const chart = page.getByTestId(testId);
  await chart.scrollIntoViewIfNeeded();
  const surface = chart.locator(".recharts-wrapper");
  await expect(surface).toBeVisible();

  const box = await surface.boundingBox();
  expect(box, `${testId} should have a measurable Recharts surface`).not.toBeNull();

  const tooltip = chart.getByRole("status");
  const positions = [0.2, 0.35, 0.5, 0.65, 0.8];
  let appeared = false;

  for (const y of positions) {
    for (const x of positions) {
      await page.mouse.move(box!.x + box!.width * x, box!.y + box!.height * y);
      await page.waitForTimeout(25);
      if (await tooltip.isVisible().catch(() => false)) {
        appeared = true;
        break;
      }
    }
    if (appeared) break;
  }

  expect(appeared, `${testId} should show the shared tooltip on hover`).toBe(true);
  await expect(tooltip).not.toHaveText("");

  const tooltipStyles = await tooltip.evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      backgroundColor: styles.backgroundColor,
      borderColor: styles.borderColor,
      borderRadius: styles.borderRadius,
      color: styles.color,
    };
  });
  expect(tooltipStyles.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  expect(tooltipStyles.borderColor).not.toBe("rgba(0, 0, 0, 0)");
  expect(tooltipStyles.borderRadius).not.toBe("0px");
  expect(tooltipStyles.color).not.toBe("");

  await page.mouse.move(0, 0);
}

test("Executive Metrics uses the shared chart and reporting-window contracts", async ({ page, baseURL }, testInfo) => {
  test.skip(!baseURL, "A Factory base URL is required.");
  await prepareAnalyticsFixture(page, baseURL!);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/dashboard/general-manager/analytics");

  await expect(page.getByTestId("executive-metrics-dashboard")).toBeVisible();

  const pageHeader = page
    .getByRole("heading", { name: "Executive Metrics", exact: true })
    .locator("xpath=ancestor::section[1]");
  await expect(pageHeader.getByRole("link", { name: "Dashboard", exact: true })).toHaveCount(0);
  await expect(pageHeader.getByRole("link", { name: "Approval queue", exact: true })).toHaveCount(0);

  for (const chartId of [
    "operational",
    "production",
    "inventory",
    "approvals",
    "finance",
    "performance",
    "orders",
  ]) {
    await expect(page.getByTestId(`${chartId}-reporting-window`)).toBeVisible();
  }

  const widths = await page.evaluate(() => {
    const cardWidth = (testId: string) => {
      const chart = document.querySelector(`[data-testid="${testId}"]`);
      return chart?.closest('[data-slot="chart-card"]')?.getBoundingClientRect().width ?? 0;
    };
    return {
      performance: cardWidth("performance-radar-chart"),
      production: cardWidth("production-chart"),
      orders: cardWidth("orders-chart"),
    };
  });
  expect(widths.performance).toBeGreaterThan(widths.production * 1.7);
  expect(Math.abs(widths.performance - widths.orders)).toBeLessThanOrEqual(2);

  const operationalTable = page.getByRole("table", { name: "Operational performance source data" });
  const productionTable = page.getByRole("table", { name: "Production output vs plan" });
  await expect(operationalTable.getByRole("row")).toHaveCount(9);
  await expect(productionTable.getByRole("row")).toHaveCount(9);

  await page.getByTestId("operational-reporting-window").click();
  await page.getByRole("option", { name: "Last 4 weeks" }).click();
  await expect(operationalTable.getByRole("row")).toHaveCount(5);
  await expect(productionTable.getByRole("row")).toHaveCount(9);

  const colorAudit = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const requiredTokens = [
      "--chart-primary",
      "--chart-secondary",
      "--chart-success",
      "--chart-warning",
      "--chart-destructive",
      "--chart-info",
      "--chart-neutral",
      "--chart-grid",
      "--chart-axis",
      "--chart-label",
      "--chart-legend",
      "--chart-tooltip-background",
      "--chart-tooltip-border",
    ];
    const missingTokens = requiredTokens.filter((token) => !root.getPropertyValue(token).trim());
    const defaultLibraryColors = new Set(["#ccc", "#fff", "#8884d8", "#82ca9d"]);
    const defaultColorAttributes = Array.from(document.querySelectorAll('[data-slot="chart"] svg [fill], [data-slot="chart"] svg [stroke]'))
      .flatMap((element) => [element.getAttribute("fill"), element.getAttribute("stroke")])
      .filter((value): value is string => Boolean(value))
      .filter((value) => defaultLibraryColors.has(value.toLowerCase()));
    return { missingTokens, defaultColorAttributes };
  });
  expect(colorAudit.missingTokens).toEqual([]);
  expect(colorAudit.defaultColorAttributes).toEqual([]);

  const responsiveContainers = page.locator('[data-slot="chart"] > .recharts-responsive-container');
  await expect(responsiveContainers).toHaveCount(7);
  for (const container of await responsiveContainers.all()) {
    await expect(container.locator("svg.recharts-surface")).toBeVisible();
  }

  for (const chartId of [
    "operational-trend-chart",
    "production-chart",
    "inventory-chart",
    "approval-chart",
    "finance-chart",
    "performance-radar-chart",
    "orders-chart",
  ]) {
    await expectInteractiveTooltip(page, chartId);
  }

  await injectAxe(page);
  await checkA11y(page, undefined, {
    axeOptions: {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    },
    includedImpacts: ["serious", "critical"],
  });

  await testInfo.attach("executive-metrics-desktop-light-ltr", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });

  await page.evaluate(() => {
    window.localStorage.setItem("maharaja-theme", "dark");
    window.localStorage.setItem("maharaja-language", "ar");
    document.cookie = "maharaja-theme=dark; path=/; samesite=lax";
    document.cookie = "maharaja-language=ar; path=/; samesite=lax";
  });
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  await page.setViewportSize({ width: 360, height: 800 });
  await expectNoHorizontalOverflow(page);
  for (const chartId of ["operational", "production", "inventory", "approvals", "finance", "performance", "orders"]) {
    await expect(page.getByTestId(`${chartId}-reporting-window`)).toBeVisible();
  }

  await testInfo.attach("executive-metrics-mobile-dark-rtl", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });
});
