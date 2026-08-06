import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";

const notifications = [
  {
    id: "notif-low-stock",
    recipientUserId: "inventory-user",
    type: "low_stock_detected",
    priority: "urgent",
    titleEn: "Critical stock threshold",
    titleAr: "حد مخزون حرج",
    messageEn: "Cardamom stock is below the replenishment threshold.",
    messageAr: "مخزون الهيل أقل من حد إعادة التوريد.",
    isRead: false,
    createdAt: "2026-07-22T08:30:00Z",
  },
  {
    id: "notif-document",
    recipientUserId: "inventory-user",
    type: "document_export_complete",
    priority: "normal",
    titleEn: "Finance export complete",
    titleAr: "اكتمل التصدير المالي",
    messageEn: "The inventory valuation export is ready.",
    messageAr: "تصدير تقييم المخزون جاهز.",
    isRead: true,
    createdAt: "2026-07-21T12:00:00Z",
  },
  {
    id: "notif-approval",
    recipientUserId: "inventory-user",
    type: "inventory_adjustment_submitted",
    priority: "normal",
    titleEn: "Adjustment awaiting approval",
    titleAr: "تسوية بانتظار الموافقة",
    messageEn: "Open the submitted adjustment record.",
    messageAr: "افتح سجل التسوية المرسل.",
    sourceEventId: "adjustment-request-123",
    isRead: true,
    createdAt: "2026-07-21T11:00:00Z",
  },
];

const routedNotificationCases = [
  { id: "notif-receipt", type: "goods_receipt_recorded", sourceEventId: "receipt-123", expectedHref: "/dashboard/inventory/goods-receipts/saved?id=receipt-123" },
  { id: "notif-wac", type: "wac_spike_detected", expectedHref: "/dashboard/inventory/goods-receipts" },
  { id: "notif-expiry-soon", type: "expiry_soon", expectedHref: "/dashboard/inventory" },
  { id: "notif-expired", type: "inventory_batches_expired", expectedHref: "/dashboard/inventory/inventory-adjustment" },
  { id: "notif-production", type: "production.finalized", sourceEventId: "batch-123", expectedHref: "/dashboard/production/batches/batch-123" },
  { id: "notif-branch", type: "approval.queue", sourceEventId: "branch-123", expectedHref: "/dashboard/inventory/branch-direct-distribution-queue" },
  { id: "notif-kitchen", type: "kitchen_request_submitted", sourceEventId: "kitchen-123", expectedHref: "/dashboard/kitchen/requests?request=kitchen-123" },
];

notifications.push(...routedNotificationCases.map(({ expectedHref: _, ...item }) => ({
  ...item,
  recipientUserId: "inventory-user",
  priority: "normal",
  titleEn: item.type,
  titleAr: item.type,
  messageEn: "Route audit",
  messageAr: "Route audit",
  isRead: true,
  createdAt: "2026-07-21T10:00:00Z",
})));

async function loginAsInventory(page: Page) {
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function installNotificationApi(page: Page, state: { failFeed: boolean; delayFeed: boolean }) {
  await page.route("**/api/factory/kitchen/requests**", async (route) => {
    await route.fulfill({ json: [{
      id: "kitchen-123",
      status: "SUBMITTED",
      requestedByUserId: "inventory-user",
      submittedAt: "2026-07-21T10:00:00Z",
      approvedByUserId: null,
      approvedAt: null,
      dispatchedAt: null,
      receivedAt: null,
      dispatchVoucherId: null,
      decisionReason: null,
      rejectionReason: null,
      lines: [{ id: "line-123", itemId: "sku-123", requestedQtyG: 1000, approvedQtyG: null, needByDate: "2026-07-22" }],
    }] });
  });

  return page.route("**/api/factory/notifications/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/recent")) {
      const isCenterFeed = url.searchParams.get("limit") === "50";
      if (isCenterFeed && state.delayFeed) {
        state.delayFeed = false;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      if (isCenterFeed && state.failFeed) {
        await route.fulfill({ status: 500, json: { message: "Notification feed unavailable" } });
        return;
      }
      await route.fulfill({ json: notifications });
      return;
    }

    const marked = notifications.find((item) => url.pathname.includes(item.id));
    await route.fulfill({ json: marked ? { ...marked, isRead: true } : {} });
  });
}

async function expectStackedDrawerActions(page: Page) {
  const geometry = await page.getByRole("dialog").evaluate((dialog) => {
    const footer = dialog.querySelector<HTMLElement>("[data-notification-actions]")!;
    const actions = Array.from(footer.querySelectorAll<HTMLElement>("[data-notification-cta]"));
    const footerStyle = getComputedStyle(footer);
    const availableWidth = footer.clientWidth
      - Number.parseFloat(footerStyle.paddingInlineStart)
      - Number.parseFloat(footerStyle.paddingInlineEnd);
    return {
      availableWidth,
      actions: actions.map((action) => {
        const rect = action.getBoundingClientRect();
        return { width: rect.width, height: rect.height, top: rect.top, bottom: rect.bottom };
      }),
    };
  });

  expect(geometry.actions).toHaveLength(2);
  for (const action of geometry.actions) {
    expect(action.width).toBeCloseTo(geometry.availableWidth, 0);
    expect(action.height).toBeGreaterThanOrEqual(44);
  }
  expect(geometry.actions[1].top).toBeGreaterThan(geometry.actions[0].bottom);
}

async function feedHeaderGeometry(page: Page) {
  return page.locator("[data-slot='notification-center-card'] [data-slot='card-header']").evaluate((header) => {
    const heading = header.querySelector<HTMLElement>("[data-slot='card-header-heading']")!.getBoundingClientRect();
    const filters = header.querySelector<HTMLElement>("[data-slot='notification-feed-filters']")!.getBoundingClientRect();
    return {
      heading: { left: heading.left, right: heading.right, centerY: heading.top + heading.height / 2 },
      filters: { left: filters.left, right: filters.right, centerY: filters.top + filters.height / 2 },
    };
  });
}

test.describe("shared Factory Notification Center", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("uses the focused card header and opens details in-context with accessible focus behavior", async ({ page }) => {
    test.setTimeout(60_000);
    const apiState = { failFeed: false, delayFeed: true };
    await installNotificationApi(page, apiState);
    await loginAsInventory(page);

    await page.goto("/dashboard/notifications");
    const card = page.locator("[data-slot='notification-center-card']");
    await expect(card).toBeVisible();
    await expect(card.getByRole("status", { name: "Loading notifications" })).toBeVisible();
    await expect(card.getByLabel("Notification view")).toBeVisible();
    await expect(card.getByLabel("Priority filter")).toBeVisible();
    await expect(card.getByLabel("Source filter")).toHaveCount(0);
    await expect(card.getByRole("switch")).toHaveCount(0);
    await expect(page.locator("[data-slot='mini-kpi']")).toHaveCount(0);
    await expect(card.getByRole("combobox")).toHaveCount(2);
    await expect(page.getByRole("link", { name: /back to dashboard/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /notification settings/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /refresh|reload/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Mark all read" })).toBeVisible();

    const header = await feedHeaderGeometry(page);
    expect(header.filters.left).toBeGreaterThan(header.heading.right);
    expect(Math.abs(header.filters.centerY - header.heading.centerY)).toBeLessThanOrEqual(2);

    await page.getByLabel("Notification view").click();
    await page.getByRole("option", { name: /Unread/ }).click();
    await expect(card.locator("[data-notification-id='notif-low-stock']")).toBeVisible();
    await expect(card.locator("[data-notification-id='notif-document']")).toHaveCount(0);
    await page.getByLabel("Notification view").click();
    await page.getByRole("option", { name: /All/ }).click();

    const row = card.locator("[data-notification-id='notif-low-stock']");
    await expect(row).toBeVisible();
    await row.focus();
    await row.press("Enter");

    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute("data-logical-side", "end");
    await expect(sheet).toHaveAttribute("data-side", "right");
    await expect.poll(() => sheet.evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThanOrEqual(640);
    await expect(page).toHaveURL(/\/dashboard\/notifications#notif-low-stock$/);
    await expect(page).not.toHaveURL(/\/dashboard\/notifications\/notif-low-stock/);
    await expect(sheet.getByText("Cardamom stock is below the replenishment threshold.")).toBeVisible();
    await expect(sheet.getByRole("link", { name: "Replenish stock" })).toBeVisible();
    await expect(sheet.getByRole("link", { name: "Replenish stock" })).toHaveAttribute(
      "href",
      "/dashboard/inventory/new-goods-receipt",
    );
    await expectStackedDrawerActions(page);

    await page.keyboard.press("Tab");
    await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest("[role='dialog']")))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(row).toBeFocused();
    await expect(page).toHaveURL(/\/dashboard\/notifications$/);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await row.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const transitionDuration = await page.getByRole("dialog").evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(Number.parseFloat(transitionDuration)).toBeLessThanOrEqual(0.01);
    await page.keyboard.press("Escape");

    await page.getByLabel("Priority filter").click();
    await page.getByRole("option", { name: "Low" }).click();
    await expect(card.getByText("You're all caught up")).toBeVisible();
    await page.getByLabel("Priority filter").click();
    await page.getByRole("option", { name: "All priorities" }).click();
    const documentRow = card.locator("[data-notification-id='notif-document']");
    await documentRow.click();
    await page.getByRole("dialog").locator("[data-notification-cta='close']").click();
    await expect(documentRow).toBeVisible();

    await card.locator("[data-notification-id='notif-approval']").click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Open linked record" })).toHaveAttribute(
      "href",
      "/dashboard/general-manager/approvals?approval=adjustment-request-123",
    );
    await page.getByRole("dialog").locator("[data-notification-cta='close']").click();

    for (const routeCase of routedNotificationCases) {
      await card.locator(`[data-notification-id='${routeCase.id}']`).click();
      await expect(page.getByRole("dialog").locator("[data-notification-cta='primary']")).toHaveAttribute(
        "href",
        routeCase.expectedHref,
      );
      await page.getByRole("dialog").locator("[data-notification-cta='close']").click();
    }

    await page.goto("/dashboard/kitchen/requests?request=kitchen-123");
    await expect(page.getByRole("dialog", { name: "Request details" })).toBeVisible();
  });

  test("resolves logical end to the left in RTL and remains overflow-safe at supported widths", async ({ page }) => {
    await installNotificationApi(page, { failFeed: false, delayFeed: false });
    await loginAsInventory(page);
    await page.evaluate(() => {
      window.localStorage.setItem("maharaja-language", "ar");
      document.cookie = "maharaja-language=ar; path=/; max-age=31536000; samesite=lax";
    });

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/dashboard/notifications");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      const card = page.locator("[data-slot='notification-center-card']");
      await expect(card.getByRole("combobox")).toHaveCount(2);
      if (viewport.width >= 768) {
        const header = await feedHeaderGeometry(page);
        expect(header.filters.right).toBeLessThan(header.heading.left);
        expect(Math.abs(header.filters.centerY - header.heading.centerY)).toBeLessThanOrEqual(2);
      }
      await page.locator("[data-notification-id='notif-low-stock']").click();
      const sheet = page.getByRole("dialog");
      await expect(sheet).toHaveAttribute("data-side", "left");
      await expect(sheet).toHaveAttribute("data-logical-side", "end");
      await expect
        .poll(() => sheet.evaluate((element) => element.getBoundingClientRect().width))
        .toBeCloseTo(Math.min(viewport.width, 672), 0);
      await expectStackedDrawerActions(page);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
      await page.keyboard.press("Escape");
    }
  });

  test("keeps loading, error, retry, deep-link, and legacy detail workflows in the shared center", async ({ page }) => {
    const apiState = { failFeed: true, delayFeed: false };
    await installNotificationApi(page, apiState);
    await loginAsInventory(page);
    await page.goto("/dashboard/notifications");

    await expect(
      page.locator("[data-slot='notification-center-card'] [data-slot='error-state']"),
    ).toContainText(/Notification feed unavailable|500/);
    apiState.failFeed = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator("[data-notification-id='notif-low-stock']")).toBeVisible();

    await page.goto("/dashboard/notifications/notif-low-stock");
    await expect(page).toHaveURL(/\/dashboard\/notifications#notif-low-stock$/);
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});
