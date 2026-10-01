import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Route } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const workspaceRoot = path.resolve(__dirname, "../../..");
const kitchenPagesPath = "apps/factory/features/kitchen-manager/ui/kitchen-manager-pages.tsx";
const createDialogPath = "apps/factory/features/kitchen-manager/ui/create-kitchen-request-dialog.tsx";

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
}

async function stubKitchenSession(page: Page, baseURL: string) {
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const session = {
    user: {
      id: "e2e-kitchen-manager",
      name: "Kitchen Manager",
      email: "kitchen.manager@maharaja.test",
      role: "kitchen_manager",
      permissions: [],
    },
    tokens: { accessToken: "e2e_kitchen_refactor_token", tokenType: "Bearer", expiresAt },
    issuedAt,
    expiresAt,
  };

  await page.context().addCookies([{ name: "maharaja_auth_session", value: session.tokens.accessToken, url: baseURL }]);
  await page.addInitScript((authSession) => {
    const serialized = JSON.stringify(authSession);
    window.localStorage.setItem("maharaja_auth_session_payload", serialized);
    window.localStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
    window.sessionStorage.setItem("maharaja_auth_session_payload", serialized);
    window.sessionStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
  }, session);
  await page.route("**/api/identity/auth/me", (route) => fulfill(route, {
    id: session.user.id,
    username: session.user.name,
    roleId: "role-kitchen-manager",
    role: "KitchenManager",
    permissions: [],
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => fulfill(route, []));
  // The Kitchen dashboard also loads production batches, and resolving requester names
  // pulls the user directory. Leaving either unstubbed lets the request reach the real
  // API, whose 401 on the fake token trips handleUnauthorized() and redirects the whole
  // test to /login — surfacing as a confusing "element not found" far from the cause.
  await page.route("**/api/factory/production-batches**", (route) => fulfill(route, []));
  await page.route("**/api/identity/users/directory**", (route) => fulfill(route, [
    { id: "Kitchen Manager", fullName: "Kitchen Manager" },
    { id: "Omar Hassan", fullName: "Omar Hassan" },
  ]));
}

type KitchenStubState = {
  createBody: Record<string, unknown> | null;
};

async function stubKitchenApi(page: Page): Promise<KitchenStubState> {
  const state: KitchenStubState = { createBody: null };
  const now = "2026-07-22T09:00:00.000Z";
  const requests = [
    {
      id: "KR-9001",
      status: "APPROVED",
      requestedByUserId: "Kitchen Manager",
      destinationLocationId: "location-kitchen-main",
      submittedAt: "2026-07-22T07:00:00.000Z",
      approvedByUserId: "Omar Hassan",
      approvedAt: "2026-07-22T08:00:00.000Z",
      dispatchedAt: null,
      receivedAt: null,
      dispatchVoucherId: null,
      decisionReason: "Bakery service-window replenishment.",
      rejectionReason: null,
      lines: [
        { id: "KRL-9001-1", itemId: "RAW-FLOUR", requestedQtyG: 24000, approvedQtyG: 24000, needByDate: "2026-07-22T12:00:00.000Z" },
        { id: "KRL-9001-2", itemId: "RAW-BUTTER", requestedQtyG: 8000, approvedQtyG: 6000, needByDate: "2026-07-22T12:00:00.000Z" },
      ],
    },
    {
      id: "KR-9002",
      status: "SUBMITTED",
      requestedByUserId: "Kitchen Manager",
      destinationLocationId: "location-kitchen-spices",
      submittedAt: now,
      approvedByUserId: null,
      approvedAt: null,
      dispatchedAt: null,
      receivedAt: null,
      dispatchVoucherId: null,
      decisionReason: null,
      rejectionReason: null,
      lines: [{ id: "KRL-9002-1", itemId: "RAW-CREAM", requestedQtyG: 12000, approvedQtyG: null, needByDate: "2026-07-22T13:00:00.000Z" }],
    },
  ];

  await page.route("**/api/factory/kitchen/requests**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "POST" && url.pathname.endsWith("/kitchen/requests")) {
      state.createBody = request.postDataJSON() as Record<string, unknown>;
      return fulfill(route, {
        ...requests[1],
        id: "KR-E2E-CREATED",
        status: "SUBMITTED",
        submittedAt: now,
      }, 201);
    }
    if (request.method() === "GET" && url.pathname.endsWith("/kitchen/requests")) {
      const status = url.searchParams.get("status");
      return fulfill(route, status ? requests.filter((item) => item.status === status) : requests);
    }
    return fulfill(route, { message: `Unhandled test route: ${request.method()} ${url.pathname}` }, 500);
  });
  await page.route("**/api/factory/skus**", (route) => fulfill(route, [{
    id: "sku-flour",
    code: "RAW-FLOUR",
    nameEn: "Flour Type 55",
    nameAr: "دقيق نوع 55",
    classification: "Raw Material",
    unitOfMeasure: "g",
    supplierId: null,
    supplierName: null,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }]));
  await page.route("**/api/factory/locations**", (route) => fulfill(route, [{
    id: "location-kitchen-main",
    code: "KITCHEN-MAIN",
    nameEn: "Main Kitchen",
    nameAr: "المطبخ الرئيسي",
    type: "Kitchen",
    isActive: true,
    isDefault: true,
    address: null,
  }, {
    id: "location-kitchen-spices",
    code: "KITCHEN-SPICES",
    nameEn: "Spices Kitchen",
    nameAr: "مطبخ البهارات",
    type: "Kitchen",
    isActive: true,
    isDefault: false,
    address: null,
  }]));
  // Kitchen Stock queries every kitchen now, so the stub has to honour locationId the
  // way the real endpoint does — otherwise each kitchen returns the same row again.
  await page.route("**/api/factory/inventory/current-stock**", (route) => {
    const rows = [{
      skuId: "sku-flour",
      skuCode: "RAW-FLOUR",
      skuNameEn: "Flour Type 55",
      locationId: "location-kitchen-main",
      locationCode: "KITCHEN-MAIN",
      quantityG: 80000,
      currentWacPerG: 0.04,
      stockValue: 3200,
      earliestExpiry: "2026-08-15",
    }];
    const locationId = new URL(route.request().url()).searchParams.get("locationId");
    return fulfill(route, locationId ? rows.filter((row) => row.locationId === locationId) : rows);
  });

  return state;
}

/** Localized "Out of Stock" status option label. */
function outOfStockLabel(direction: "ltr" | "rtl") {
  return direction === "rtl" ? "نفد المخزون" : "Out of Stock";
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(1);
}

test.describe("Kitchen module source contracts", () => {
  test("removes obsolete cards, keeps exactly four dashboard KPIs, and removes the page route", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, kitchenPagesPath), "utf8");
    const dashboardKpis = source.match(/const dashboardKpis = \[([\s\S]*?)\n\s{2}\];/)?.[1] ?? "";
    const navigation = fs.readFileSync(path.join(workspaceRoot, "apps/factory/config/navigation.ts"), "utf8");
    const routes = fs.readFileSync(path.join(workspaceRoot, "apps/factory/config/routes.ts"), "utf8");

    expect(dashboardKpis.match(/\bid:/g)).toHaveLength(4);
    expect(source).toContain("<MiniKpiGrid>");
    expect(source).not.toContain('title={t("kitchenManager.operationalChecks")}');
    expect(source).not.toContain('title={t("kitchenManager.serviceWindowRisks")}');
    expect(navigation).not.toContain("New Kitchen Request");
    expect(routes).not.toContain("kitchenNewRequest");
    expect(fs.existsSync(path.join(workspaceRoot, "apps/factory/app/dashboard/kitchen/new-request/page.tsx"))).toBe(false);
  });

  test("uses shared dialogs for request inspection and creation", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, kitchenPagesPath), "utf8");
    const createDialog = fs.readFileSync(path.join(workspaceRoot, createDialogPath), "utf8");

    expect(source).toContain("function KitchenRequestView");
    expect(source).toContain("<ViewDetailsDialog");
    expect(source).toContain("<KitchenRequestView row={row} />");
    expect(source).not.toContain('href="/dashboard/kitchen/new-request"');
    expect(createDialog).toContain("<Dialog open={open}");
    expect(createDialog).not.toContain("<Popover");
    expect(createDialog).toContain("<form");
    expect(createDialog).toContain("useNewKitchenRequest({ enabled: open })");
  });

  test("uses the shared card header for request filters and removes table search", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, kitchenPagesPath), "utf8");

    expect(source).toContain("<CardHeaderFilters");
    expect(source).toContain("headerActions={");
    expect(source).toContain("filteredRequests");
    expect(source).not.toContain("<FilterBar");
    expect(source).not.toContain('placeholder="KR-2038 / station / SKU"');
    expect(source).not.toContain('aria-label={t("kitchenManager.searchRequests")}');
  });
});

test.describe("Kitchen module interactions", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await stubKitchenSession(page, baseURL ?? "http://localhost:3000");
    await stubKitchenApi(page);
  });

  test("shows four KPIs and opens Active Kitchen Request details without navigation", async ({ page }) => {
    await page.goto("/dashboard/kitchen");
    await expect(page.getByRole("heading", { name: "Kitchen Manager Dashboard" })).toBeVisible();
    await expect(page.locator('[data-slot="kpi-card"]')).toHaveCount(4);
    await expect(page.getByText("Operational Checks", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Service Window Risks", { exact: true })).toHaveCount(0);

    const trigger = page.getByRole("button", { name: "View KR-9001" });
    const url = page.url();
    await trigger.focus();
    await trigger.press("Enter");
    const details = page.getByRole("dialog", { name: "Request Details" });
    await expect(details).toBeVisible();
    await expect(details.getByText("Requested items", { exact: true })).toBeVisible();
    await expect(details.getByText("Assigned staff", { exact: true })).toBeVisible();
    await expect(details.getByText("Omar Hassan", { exact: true })).toBeVisible();
    expect(page.url()).toBe(url);

    await page.keyboard.press("Escape");
    await expect(details).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("hides request CTAs on all other Kitchen pages", async ({ page }) => {
    const pagesWithoutRequestActions = [
      "/dashboard/kitchen",
      "/dashboard/kitchen/stock",
      "/dashboard/kitchen/deliveries",
      "/dashboard/kitchen/consumption",
      "/dashboard/kitchen/alerts",
    ];

    for (const route of pagesWithoutRequestActions) {
      await page.goto(route);
      const header = page.locator('[data-slot="page-header"]');
      await expect(header).toBeVisible();
      await expect(
        header.getByRole("button", { name: "New request", exact: true }),
      ).toHaveCount(0);
      await expect(
        header.getByRole("link", { name: "Request queue", exact: true }),
      ).toHaveCount(0);
    }

  });

  test("keeps request CTAs on the Kitchen Requests page", async ({ page }) => {
    await page.goto("/dashboard/kitchen/requests");
    const requestHeader = page.locator('[data-slot="page-header"]');
    await expect(requestHeader).toBeVisible();
    await expect(
      requestHeader.getByRole("button", { name: "New request", exact: true }),
    ).toBeVisible();
    await expect(
      requestHeader.getByRole("link", { name: "Request queue", exact: true }),
    ).toBeVisible();
  });

  test("keeps request filters in the shared responsive card header in LTR and RTL", async ({ page }) => {
    for (const direction of ["ltr", "rtl"] as const) {
      const language = direction === "rtl" ? "ar" : "en";
      const allLabel = direction === "rtl" ? "الكل" : "All";
      const spicesLabel = direction === "rtl" ? "مطبخ البهارات" : "Spices Kitchen";
      const approvedLabel = direction === "rtl" ? "معتمد" : "Approved";
      const rowActionsLabel = direction === "rtl" ? "إجراءات الصف" : "Row actions";
      await page.context().addCookies([
        { name: "maharaja-language", value: language, url: "http://localhost:3000" },
      ]);
      await page.addInitScript(
        (nextLanguage) => window.localStorage.setItem("maharaja-language", nextLanguage),
        language,
      );

      for (const viewport of [
        { width: 390, height: 844 },
        { width: 768, height: 1024 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto("/dashboard/kitchen/requests");
        await expect(page.locator("html")).toHaveAttribute("dir", direction);
        await expect(page.locator('input[placeholder="KR-2038 / station / SKU"]')).toHaveCount(0);

        const filters = page.locator('[data-slot="card-header-filters"]');
        const header = filters.locator("xpath=ancestor::*[@data-layout='interactive']");
        const triggers = filters.locator('[data-slot="select-trigger"]');

        await expect(filters).toBeVisible();
        await expect(triggers).toHaveCount(2);
        await expect(triggers.first()).toHaveAttribute("data-width", "full");
        await expect(triggers.last()).toHaveAttribute("data-width", "full");

        const geometry = await header.evaluate((element) => {
          const headingElement = element.querySelector<HTMLElement>('[data-slot="card-header-heading"]')!;
          const controlsElement = element.querySelector<HTMLElement>('[data-slot="card-header-controls"]')!;
          const headingRect = headingElement.getBoundingClientRect();
          const controlsRect = controlsElement.getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            direction: style.direction,
            flexDirection: style.flexDirection,
            flexWrap: style.flexWrap,
            heading: {
              left: headingRect.left,
              right: headingRect.right,
              bottom: headingRect.bottom,
              centerY: headingRect.top + headingRect.height / 2,
            },
            controls: {
              left: controlsRect.left,
              right: controlsRect.right,
              top: controlsRect.top,
              centerY: controlsRect.top + controlsRect.height / 2,
            },
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
          };
        });
        expect(geometry.direction).toBe(direction);
        expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth);

        const triggerBoxes = await triggers.evaluateAll((elements) => elements.map((element) => {
          const rect = element.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, width: rect.width };
        }));
        expect(Math.abs(triggerBoxes[0]!.width - triggerBoxes[1]!.width)).toBeLessThanOrEqual(1);

        if (viewport.width < 640) {
          expect(geometry.flexDirection).toBe("column");
          expect(geometry.controls.top).toBeGreaterThanOrEqual(geometry.heading.bottom);
          expect(triggerBoxes[1]!.top).toBeGreaterThanOrEqual(triggerBoxes[0]!.bottom);
        } else {
          expect(geometry.flexDirection).toBe("row");
          expect(geometry.flexWrap).toBe("nowrap");
          expect(Math.abs(geometry.heading.centerY - geometry.controls.centerY)).toBeLessThan(3);
          expect(Math.abs(triggerBoxes[0]!.top - triggerBoxes[1]!.top)).toBeLessThanOrEqual(1);
          if (direction === "ltr") {
            expect(geometry.heading.left).toBeLessThan(geometry.controls.left);
          } else {
            expect(geometry.heading.right).toBeGreaterThan(geometry.controls.right);
          }
        }

        const areaFilter = triggers.first();
        await areaFilter.focus();
        await areaFilter.press("Enter");
        const listbox = page.getByRole("listbox");
        await expect(listbox).toBeVisible();
        await expect(listbox).toHaveCSS("direction", direction);
        const listboxBox = await listbox.boundingBox();
        expect(listboxBox).not.toBeNull();
        expect(listboxBox!.x).toBeGreaterThanOrEqual(-1);
        expect(listboxBox!.x + listboxBox!.width).toBeLessThanOrEqual(viewport.width + 1);
        await page.getByRole("option", { name: spicesLabel, exact: true }).click();
        await expect(areaFilter).toBeFocused();
        await expect(page.locator("tbody tr[data-request-area]")).toHaveCount(1);

        await areaFilter.press("Enter");
        await page.getByRole("option", { name: allLabel, exact: true }).click();
        await expect(page.locator("tbody tr[data-request-area]")).toHaveCount(2);

        const statusFilter = triggers.last();
        await statusFilter.press("Enter");
        await page.getByRole("option", { name: approvedLabel, exact: true }).click();
        await expect(statusFilter).toBeFocused();
        await expect(page.locator("tbody tr[data-request-status]")).toHaveCount(1);
        await expect(page.getByText("KR-9001", { exact: true })).toBeVisible();
        await expect(page.getByText("KR-9002", { exact: true })).toBeHidden();

        if (viewport.width < 640) {
          const actionMenu = page
            .locator("tbody tr[data-request-status]")
            .first()
            .getByRole("button", { name: rowActionsLabel, exact: true });
          await actionMenu.click();
          const actionGroup = page.getByRole("group", { name: rowActionsLabel, exact: true });
          await expect(actionGroup).toBeVisible();
          const actionBox = await actionGroup.boundingBox();
          expect(actionBox).not.toBeNull();
          expect(actionBox!.x).toBeGreaterThanOrEqual(-1);
          expect(actionBox!.x + actionBox!.width).toBeLessThanOrEqual(viewport.width + 1);
          await page.keyboard.press("Escape");
          await expect(actionGroup).toHaveCount(0);
          await expect(actionMenu).toBeFocused();
        }

        await expectNoHorizontalOverflow(page);
        if (viewport.width < 640) {
          await injectAxe(page);
          await checkA11y(page, '[data-slot="card-header-filters"]', {
            axeOptions: {
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
            },
            includedImpacts: ["serious", "critical"],
            detailedReport: true,
            detailedReportOptions: { html: false },
          });
        }
      }
    }
  });

  test("creates a Kitchen Request from the New request dialog", async ({ page }) => {
    const state = await stubKitchenApi(page);
    await page.goto("/dashboard/kitchen/requests");
    const trigger = page.locator('[data-slot="page-header"]').getByRole("button", { name: "New request" });
    const url = page.url();
    await trigger.click();

    const form = page.getByRole("dialog", { name: "New Kitchen Request" });
    await expect(form).toBeVisible();
    const formSelects = form.locator('[data-slot="select-trigger"]');
    await expect(formSelects).toHaveCount(2);
    for (const select of await formSelects.all()) {
      await expect(select).toHaveAttribute("data-width", "full");
      const widths = await select.evaluate((element) => ({
        trigger: element.getBoundingClientRect().width,
        field: element.parentElement?.getBoundingClientRect().width ?? 0,
      }));
      expect(Math.abs(widths.trigger - widths.field)).toBeLessThanOrEqual(1);
    }
    const sku = form.getByRole("combobox", { name: "SKU" });
    await expect(sku).toBeEnabled();
    await sku.click();
    await page.getByRole("option", { name: "RAW-FLOUR - Flour Type 55" }).click();
    await form.locator('input[type="datetime-local"]').fill("2026-07-23T12:00");
    await form.getByRole("spinbutton").fill("16000");
    const submit = form.getByRole("button", { name: "Submit request" });
    await expect(submit).toBeEnabled();
    await submit.click();

    // Submission feedback is published through the shared global notification
    // manager, so it lands in the toaster rather than inside the dialog.
    const notification = page.locator("[data-sonner-toast]").filter({ hasText: "Request submitted" });
    await expect(notification).toBeVisible();
    await expect(notification).toContainText("KR-E2E-CREATED");
    expect(page.url()).toBe(url);
    await expect.poll(() => state.createBody).toMatchObject({
      destinationLocationId: null,
      lines: [{ itemId: "sku-flour", requestedQtyG: 16000 }],
    });
    expect(state.createBody).not.toHaveProperty("area");
    expect(state.createBody).not.toHaveProperty("station");
    expect(state.createBody).not.toHaveProperty("priority");
    expect(state.createBody).not.toHaveProperty("reason");
  });

  test("keeps the creation dialog responsive, accessible, and direction-aware", async ({ page }) => {
    for (const direction of ["ltr", "rtl"] as const) {
      const language = direction === "rtl" ? "ar" : "en";
      await page.setViewportSize({ width: 390, height: 844 });
      await page.context().addCookies([{ name: "maharaja-language", value: language, url: "http://localhost:3000" }]);
      await page.addInitScript((nextLanguage) => window.localStorage.setItem("maharaja-language", nextLanguage), language);
      await page.goto("/dashboard/kitchen/requests");
      await expect(page.locator("html")).toHaveAttribute("dir", direction);
      const trigger = page.locator('[data-slot="page-header"] [data-slot="dialog-trigger"]');
      await trigger.click();
      const dialog = page.locator('[data-slot="dialog-content"]');
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute("dir", direction);
      const formSelects = dialog.locator('[data-slot="select-trigger"]');
      await expect(formSelects).toHaveCount(2);
      for (const select of await formSelects.all()) {
        await expect(select).toHaveAttribute("data-width", "full");
        const widths = await select.evaluate((element) => ({
          trigger: element.getBoundingClientRect().width,
          field: element.parentElement?.getBoundingClientRect().width ?? 0,
        }));
        expect(Math.abs(widths.trigger - widths.field)).toBeLessThanOrEqual(1);
      }
      await expectNoHorizontalOverflow(page);
      const box = await dialog.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);

      await injectAxe(page);
      await checkA11y(page, '[data-slot="dialog-content"]', {
        axeOptions: { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } },
        includedImpacts: ["serious", "critical"],
        detailedReport: true,
        detailedReportOptions: { html: false },
      });
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
  });

  test("keeps Kitchen stock card filters equal, responsive, and keyboard accessible", async ({ page }) => {
    for (const direction of ["ltr", "rtl"] as const) {
      const language = direction === "rtl" ? "ar" : "en";
      await page.context().addCookies([{ name: "maharaja-language", value: language, url: "http://localhost:3000" }]);
      await page.addInitScript((nextLanguage) => window.localStorage.setItem("maharaja-language", nextLanguage), language);

      for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
        await page.setViewportSize(viewport);
        await page.goto("/dashboard/kitchen/stock");
        await expect(page.locator("html")).toHaveAttribute("dir", direction);

        const filters = page.locator('[data-slot="card-header-filters"]');
        const triggers = filters.locator('[data-slot="select-trigger"]');
        await expect(triggers).toHaveCount(2);
        await expect(triggers.first()).toHaveAttribute("data-width", "full");
        await expect(triggers.last()).toHaveAttribute("data-width", "full");

        const initialBoxes = await triggers.evaluateAll((elements) => elements.map((element) => {
          const rect = element.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, width: rect.width };
        }));
        expect(Math.abs(initialBoxes[0]!.width - initialBoxes[1]!.width)).toBeLessThanOrEqual(1);
        if (viewport.width < 480) {
          expect(initialBoxes[1]!.top).toBeGreaterThanOrEqual(initialBoxes[0]!.bottom);
        } else {
          expect(Math.abs(initialBoxes[0]!.top - initialBoxes[1]!.top)).toBeLessThanOrEqual(1);
        }

        const statusFilter = triggers.last();
        await expect(page.locator('tbody tr[data-stock-status]')).toHaveCount(1);

        // Open and choose by name. `End` depended on which option happened to
        // sort last, and on the stub row's expiry relative to the run date.
        // The stub holds 80,000 g, so "Out of stock" never matches it.
        await statusFilter.focus();
        await statusFilter.press("Enter");
        await expect(page.getByRole("listbox")).toBeVisible();
        await page.getByRole("option", { name: outOfStockLabel(direction) }).click();

        await expect(statusFilter).toBeFocused();
        await expect(page.getByRole("listbox")).toHaveCount(0);
        await expect(statusFilter).toHaveAttribute("aria-expanded", "false");
        await expect(page.locator('tbody tr[data-stock-status]')).toHaveCount(0);
        const selectedWidth = await statusFilter.evaluate((element) => element.getBoundingClientRect().width);
        expect(Math.abs(selectedWidth - initialBoxes[1]!.width)).toBeLessThanOrEqual(1);
        await expectNoHorizontalOverflow(page);
      }
    }
  });
});
