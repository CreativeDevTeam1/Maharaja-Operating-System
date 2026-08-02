import { expect, test, type Page, type Route } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import {
  findActiveNavigationItem,
  isNavigationPathMatch,
  normalizeNavigationPath,
} from "@maharaja/ui/lib/navigation";
import { factoryNavGroups } from "../config/navigation";

const navigationItems = factoryNavGroups.flatMap((group) => group.items);

const generalManagerPermissions = [
  "inventory.view",
  "inventory.post",
  "goods_receipts.record",
  "adjustments.read",
  "adjustments.submit",
  "adjustments.approve",
  "employee_consumption.read",
  "employee_consumption.submit",
  "employee_consumption.approve",
  "users.read",
  "users.manage",
  "roles.manage",
  "skus.manage",
  "suppliers.manage",
  "notifications.view",
  "stock.recompute",
  "locations.manage",
];

type NavigationPersona = {
  id: string;
  name: string;
  role: "GeneralManager" | "InventoryManager" | "KitchenManager";
  permissions: string[];
};

const generalManagerPersona: NavigationPersona = {
  id: "e2e-sidebar-navigation-gm",
  name: "Navigation General Manager",
  role: "GeneralManager",
  permissions: generalManagerPermissions,
};

const scopedPersonas = [
  {
    persona: {
      id: "e2e-sidebar-navigation-inventory",
      name: "Navigation Inventory Manager",
      role: "InventoryManager",
      permissions: [
        "inventory.view",
        "inventory.post",
        "goods_receipts.record",
        "adjustments.read",
        "adjustments.submit",
        "employee_consumption.read",
        "employee_consumption.submit",
        "skus.manage",
        "suppliers.manage",
        "notifications.view",
      ],
    } satisfies NavigationPersona,
    href: "/dashboard/inventory/inventory-adjustment",
    sectionLabel: "Main Inventory",
    hiddenSectionLabel: "Kitchen Operations",
  },
  {
    persona: {
      id: "e2e-sidebar-navigation-kitchen",
      name: "Navigation Kitchen Manager",
      role: "KitchenManager",
      permissions: ["notifications.view"],
    } satisfies NavigationPersona,
    href: "/dashboard/kitchen/requests",
    sectionLabel: "Kitchen Operations",
    hiddenSectionLabel: "Main Inventory",
  },
] as const;

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(json),
  });
}

async function prepareNavigationFixture(
  page: Page,
  persona: NavigationPersona,
) {
  await page.route("**/api/factory/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;

    if (pathname === "/api/factory/auth/login") {
      return fulfill(route, {
        token: "e2e_sidebar_navigation_token",
        expiresAtUtc: "2036-07-28T00:00:00.000Z",
        username: persona.name,
        role: persona.role,
        permissions: persona.permissions,
        kitchenLocationId: null,
      });
    }

    if (pathname === "/api/factory/auth/me") {
      return fulfill(route, {
        id: persona.id,
        username: persona.name,
        roleId: `role-${persona.role.toLowerCase()}`,
        role: persona.role,
        permissions: persona.permissions,
        kitchenLocationId: null,
      });
    }

    if (pathname === "/api/factory/notifications/recent") {
      return fulfill(route, []);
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
      });
    }

    if (pathname === "/api/factory/admin/approval-queue") {
      return fulfill(route, { totalCount: 0, items: [] });
    }

    return fulfill(route, []);
  });
}

async function login(
  page: Page,
  next = "/dashboard/inventory",
  persona = generalManagerPersona,
) {
  await prepareNavigationFixture(page, persona);
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator("#email:visible").fill("navigation-gm");
  await page.locator("#password:visible").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replaceAll("/", "\\/")}$`));
}

function sidebar(page: Page) {
  // Scope to the shell's primary navigation. Pages also render breadcrumb and
  // pagination landmarks, so a bare [role="navigation"] matches several nodes.
  return page.getByRole("navigation", { name: "Primary navigation" });
}

async function expectSingleActivePath(
  page: Page,
  href: string,
  sectionLabel: string,
) {
  const primaryNavigation = sidebar(page);
  const activeItems = primaryNavigation.locator(
    '[data-sidebar="menu-button"][data-active="true"]',
  );
  const activeSections = primaryNavigation.locator(
    '[data-sidebar="group-label"][data-current-section="true"]',
  );

  await expect(activeItems).toHaveCount(1);
  await expect(activeItems).toHaveAttribute("href", href);
  await expect(activeItems).toHaveAttribute("aria-current", "page");
  await expect(
    primaryNavigation.locator(
      '[data-sidebar="menu-button"][data-active="false"][aria-current]',
    ),
  ).toHaveCount(0);
  await expect(activeSections).toHaveCount(1);
  await expect(activeSections).toHaveText(sectionLabel);
}

test.describe("shared active-route resolution", () => {
  test("normalizes route-only state without confusing sibling prefixes", () => {
    expect(normalizeNavigationPath("/dashboard/inventory/?page=2#stock")).toBe(
      "/dashboard/inventory",
    );
    expect(
      isNavigationPathMatch(
        "/dashboard/inventory-audit",
        "/dashboard/inventory",
      ),
    ).toBe(false);
    expect(
      isNavigationPathMatch("/dashboard/anything", "/dashboard", true),
    ).toBe(false);
  });

  test("chooses the most specific configured item for every navigation group", () => {
    expect(
      findActiveNavigationItem(
        "/dashboard/inventory/alerts-monitoring",
        navigationItems,
      )?.href,
    ).toBe("/dashboard/inventory/alerts-monitoring");
    expect(
      findActiveNavigationItem("/dashboard/kitchen/requests", navigationItems)
        ?.href,
    ).toBe("/dashboard/kitchen/requests");
    expect(
      findActiveNavigationItem(
        "/dashboard/production/batches/batch-123",
        navigationItems,
      )?.href,
    ).toBe("/dashboard/production/batches");
    expect(
      findActiveNavigationItem("/dashboard/suppliers", navigationItems)?.href,
    ).toBe("/dashboard/suppliers");
  });

  test("gives each configured route one canonical active destination", () => {
    for (const item of navigationItems) {
      expect(findActiveNavigationItem(item.href, navigationItems)?.href).toBe(
        item.href,
      );
    }
  });
});

test.describe("Factory sidebar active navigation", () => {
  test("signs out without preserving the previous role's route", async ({ page }) => {
    await login(page, "/dashboard/admin/roles");
    await page.getByRole("button", { name: "Open account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  for (const {
    persona,
    href,
    sectionLabel,
    hiddenSectionLabel,
  } of scopedPersonas) {
    test(`${persona.name} receives one role-scoped active path`, async ({
      page,
    }) => {
      await login(page, href, persona);
      await expectSingleActivePath(page, href, sectionLabel);
      await expect(
        sidebar(page)
          .locator('[data-sidebar="group-label"]')
          .filter({ hasText: hiddenSectionLabel }),
      ).toHaveCount(0);
    });
  }

  test("updates one active path across siblings, sections, history, and refresh", async ({
    page,
  }) => {
    await login(page);
    await expectSingleActivePath(
      page,
      "/dashboard/inventory",
      "Main Inventory",
    );

    // The shell renders the localized `nav.alerts` value, not the config label.
    const inventoryAlerts = sidebar(page).getByRole("link", {
      name: "Alerts",
      exact: true,
    });
    await inventoryAlerts.focus();
    await expect(inventoryAlerts).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/dashboard\/inventory\/alerts-monitoring$/);
    await expectSingleActivePath(
      page,
      "/dashboard/inventory/alerts-monitoring",
      "Main Inventory",
    );
    await expect(
      sidebar(page).getByRole("link", { name: "Inventory", exact: true }),
    ).toHaveAttribute("data-active", "false");

    await sidebar(page)
      .getByRole("link", { name: "Kitchen Requests", exact: true })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/kitchen\/requests$/);
    await expectSingleActivePath(
      page,
      "/dashboard/kitchen/requests",
      "Kitchen Operations",
    );
    await expect(
      sidebar(page).getByRole("link", { name: "Kitchen", exact: true }),
    ).toHaveAttribute("data-active", "false");

    await sidebar(page)
      .getByRole("link", { name: "Suppliers", exact: true })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/suppliers$/);
    await expectSingleActivePath(
      page,
      "/dashboard/suppliers",
      "Main Inventory",
    );

    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard\/kitchen\/requests$/);
    await expectSingleActivePath(
      page,
      "/dashboard/kitchen/requests",
      "Kitchen Operations",
    );

    await page.goForward();
    await expect(page).toHaveURL(/\/dashboard\/suppliers$/);
    await expectSingleActivePath(
      page,
      "/dashboard/suppliers",
      "Main Inventory",
    );

    await page.reload();
    await expectSingleActivePath(
      page,
      "/dashboard/suppliers",
      "Main Inventory",
    );

    await injectAxe(page);
    await checkA11y(page, '[role="navigation"]', {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
    });
  });

  test("preserves the active item in collapsed, RTL, and mobile sidebars", async ({
    page,
  }) => {
    await login(page, "/dashboard/kitchen/requests");
    await expectSingleActivePath(
      page,
      "/dashboard/kitchen/requests",
      "Kitchen Operations",
    );

    await page.locator('[data-sidebar="trigger"]').click();
    await expect(
      page.locator('[data-slot="sidebar"][data-state]'),
    ).toHaveAttribute("data-state", "collapsed");
    await expectSingleActivePath(
      page,
      "/dashboard/kitchen/requests",
      "Kitchen Operations",
    );

    await page.getByRole("button", { name: "Select language" }).click();
    await page.getByRole("menuitemradio", { name: /العربية/ }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(
      page.locator('[data-slot="sidebar"][data-state]'),
    ).toHaveAttribute("data-state", "collapsed");
    await expect(
      page.locator('[data-slot="sidebar"][data-state]'),
    ).toHaveAttribute("data-side", "right");
    await expect(
      page.locator(
        '[role="navigation"] [data-sidebar="menu-button"][data-active="true"]',
      ),
    ).toHaveAttribute("href", "/dashboard/kitchen/requests");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-sidebar="trigger"]').click();
    const mobileSidebar = page.locator(
      '[data-sidebar="sidebar"][data-mobile="true"]',
    );
    await expect(mobileSidebar).toBeVisible();
    await expect(
      mobileSidebar.locator(
        '[data-sidebar="menu-button"][data-active="true"]',
      ),
    ).toHaveCount(1);
    await expect(
      mobileSidebar.locator(
        '[data-sidebar="menu-button"][data-active="true"]',
      ),
    ).toHaveAttribute("aria-current", "page");
  });
});
