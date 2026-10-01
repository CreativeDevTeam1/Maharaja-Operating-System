import { expect, test, type Page, type Route } from "@playwright/test";

const session = {
  user: {
    id: "e2e-notification-admin",
    name: "Notification Administrator",
    email: "notifications@maharaja.test",
    role: "factory_admin",
    permissions: ["admin.dashboard.view", "notifications.view"],
  },
  tokens: {
    accessToken: "e2e_notification_navigation_token",
    tokenType: "Bearer",
    expiresAt: "2036-07-26T00:00:00.000Z",
  },
  issuedAt: "2026-07-26T00:00:00.000Z",
  expiresAt: "2036-07-26T00:00:00.000Z",
};

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(json),
  });
}

async function prepareNotificationFixture(page: Page) {
  await page.route("**/api/factory/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;

    if (pathname === "/api/identity/auth/login") {
      return fulfill(route, {
        token: session.tokens.accessToken,
        expiresAtUtc: session.expiresAt,
        username: session.user.name,
        role: "FactoryAdmin",
        permissions: session.user.permissions,
        kitchenLocationId: null,
      });
    }

    if (pathname === "/api/identity/auth/me") {
      return fulfill(route, {
        id: session.user.id,
        username: session.user.name,
        roleId: "role-factory-admin",
        role: "FactoryAdmin",
        permissions: session.user.permissions,
        kitchenLocationId: null,
      });
    }

    if (pathname === "/api/factory/notifications/recent") {
      return fulfill(route, [
        {
          id: "notification-critical-approval",
          recipientUserId: session.user.id,
          type: "Approval Alert",
          priority: "Critical",
          titleEn: "Approval queue SLA breach",
          titleAr: "\u062a\u062c\u0627\u0648\u0632 \u0645\u0647\u0644\u0629 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0627\u062a",
          messageEn: "One governed request needs immediate review.",
          messageAr: "\u064a\u062d\u062a\u0627\u062c \u0637\u0644\u0628 \u062e\u0627\u0636\u0639 \u0644\u0644\u062d\u0648\u0643\u0645\u0629 \u0625\u0644\u0649 \u0645\u0631\u0627\u062c\u0639\u0629 \u0641\u0648\u0631\u064a\u0629.",
          isRead: false,
          createdAt: "2026-07-26T00:00:00.000Z",
        },
      ]);
    }

    if (pathname === "/api/factory/notifications/mark-all-read") {
      return fulfill(route, {});
    }

    if (pathname === "/api/factory/admin/dashboard") {
      return fulfill(route, {
        inventoryValue: 0,
        currentStockG: 0,
        activeSkuCount: 0,
        lowStockSkuCount: 0,
        expiringBatchCount: 0,
        pendingApprovalCount: 0,
        discrepancyCount: 0,
        pendingFinancialOutboundCount: 0,
        approvalBreakdown: [],
        analytics: {
          currency: "EGP",
          periods: [],
          approvalStatus: [],
          inventoryByLocation: [],
          performanceByArea: [],
        },
      });
    }

    if (pathname === "/api/factory/admin/approval-queue") {
      return fulfill(route, { totalCount: 0, items: [] });
    }

    return fulfill(route, []);
  });
}

test("clears read notification attention while preserving timed feedback across a route transition", async ({
  page,
}) => {
  await prepareNotificationFixture(page);
  await page.goto("/login?next=/dashboard/notifications");
  const notificationsResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/factory/notifications/recent" &&
      response.status() === 200,
  );
  await page.locator("#email:visible").fill("notification-admin");
  await page.locator("#password:visible").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard\/notifications$/);
  await notificationsResponse;

  const alertTitle = page.getByText("Urgent notifications need attention", {
    exact: true,
  });
  await expect(alertTitle).toBeVisible();

  await page.getByRole("button", { name: "Mark all read", exact: true }).click();
  const success = page.getByText("All notifications marked as read", {
    exact: true,
  });
  await expect(success).toBeVisible();
  await expect(alertTitle).toHaveCount(0);

  await page
    .getByRole("navigation", { name: "Primary navigation" })
    .getByRole("link", { name: "Dashboard", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await expect(alertTitle).toHaveCount(0);
  await expect(success).toBeVisible();
  await expect(success).toHaveCount(0, { timeout: 7_000 });
  await expect(alertTitle).toHaveCount(0);
});
