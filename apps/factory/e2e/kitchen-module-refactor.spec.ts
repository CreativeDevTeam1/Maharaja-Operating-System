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
  await page.route("**/api/factory/auth/me", (route) => fulfill(route, {
    id: session.user.id,
    username: session.user.name,
    roleId: "role-kitchen-manager",
    role: "KitchenManager",
    permissions: [],
    kitchenLocationId: "location-kitchen-main",
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => fulfill(route, []));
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
      status: "APPROVED_FULL",
      requestedByUserId: "Main Kitchen Manager",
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
      requestedByUserId: "Main Kitchen Manager",
      destinationLocationId: "location-kitchen-main",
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
    {
      // A terminal status the queue used to collapse into "Draft".
      id: "KR-9003",
      status: "CLOSED",
      requestedByUserId: "Main Kitchen Manager",
      destinationLocationId: "location-kitchen-main",
      submittedAt: "2026-07-21T07:00:00.000Z",
      approvedByUserId: "Omar Hassan",
      approvedAt: "2026-07-21T08:00:00.000Z",
      dispatchedAt: "2026-07-21T09:00:00.000Z",
      receivedAt: "2026-07-21T10:00:00.000Z",
      dispatchVoucherId: "DV-9003",
      decisionReason: null,
      rejectionReason: null,
      lines: [{ id: "KRL-9003-1", itemId: "RAW-SUGAR", requestedQtyG: 5000, approvedQtyG: 5000, needByDate: "2026-07-21T12:00:00.000Z" }],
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
  await page.route("**/api/factory/locations**", (route) => fulfill(route, [
    {
      id: "location-kitchen-main",
      code: "KITCHEN-MAIN",
      nameEn: "Main Kitchen",
      nameAr: "المطبخ الرئيسي",
      type: "Kitchen",
      isActive: true,
      isDefault: true,
      address: null,
    },
    {
      id: "location-kitchen-spices",
      code: "KITCHEN-SPICES",
      nameEn: "Spices Kitchen",
      nameAr: "مطبخ البهارات",
      type: "Kitchen",
      isActive: true,
      isDefault: false,
      address: null,
    },
    {
      id: "location-factory-main",
      code: "FACTORY-MAIN",
      nameEn: "Factory Main",
      nameAr: "المصنع الرئيسي",
      type: "Factory",
      isActive: true,
      isDefault: false,
      address: null,
    },
  ]));
  const batch = (over: Record<string, unknown>) => ({
    id: "batch-0000-0000-0000-000000000000",
    recipeVersionId: "recipe-version-1",
    outputSkuId: "sku-flour",
    outputLocationId: "location-kitchen-main",
    plannedOutputQtyG: 50000,
    status: "IN_PROGRESS",
    startedAt: "2026-07-22T06:00:00.000Z",
    startedByUserId: "Main Kitchen Manager",
    finalizedAt: null,
    finalizedByUserId: null,
    effectiveCostPerG: null,
    hasDeviation: false,
    deviationAcknowledgedAt: null,
    deviationAcknowledgedByUserId: null,
    deviationAcknowledgedNotes: null,
    deviationStatus: null,
    deviationReviewedAt: null,
    deviationReviewedByUserId: null,
    deviationReviewNotes: null,
    unabsorbedShrinkG: null,
    stages: [],
    ingredients: [],
    ...over,
  });
  await page.route("**/api/factory/production-batches**", (route) => fulfill(route, [
    batch({
      id: "batch-main-1",
      ingredients: [
        { id: "ing-over", ingredientSkuId: "sku-flour", plannedQuantityG: 10000, consumedQuantityG: 12500, costPerUnitG: 0.04, finalQuantityG: null },
        { id: "ing-under", ingredientSkuId: "sku-cream", plannedQuantityG: 4000, consumedQuantityG: 3600, costPerUnitG: 0.09, finalQuantityG: null },
        { id: "ing-onplan", ingredientSkuId: "sku-flour", plannedQuantityG: 2000, consumedQuantityG: 2000, costPerUnitG: 0.04, finalQuantityG: null },
        // Not consumed yet — must not render as a 100% under-plan variance.
        { id: "ing-pending", ingredientSkuId: "sku-flour", plannedQuantityG: 7000, consumedQuantityG: null, costPerUnitG: null, finalQuantityG: null },
      ],
    }),
    batch({
      id: "batch-spices-1",
      outputLocationId: "location-kitchen-spices",
      hasDeviation: true,
      ingredients: [
        { id: "ing-spice", ingredientSkuId: "sku-flour", plannedQuantityG: 900, consumedQuantityG: 900, costPerUnitG: 1.2, finalQuantityG: null },
      ],
    }),
    // Not a kitchen — must be excluded from both the consumption table and alerts.
    batch({
      id: "batch-factory-1",
      outputLocationId: "location-factory-main",
      hasDeviation: true,
      ingredients: [
        { id: "ing-factory", ingredientSkuId: "sku-flour", plannedQuantityG: 500, consumedQuantityG: 999, costPerUnitG: 0.04, finalQuantityG: null },
      ],
    }),
  ]));
  // Registered after the broader glob above: Playwright matches the newest route first.
  await page.route("**/api/factory/production-batches/exceptions**", (route) => fulfill(route, []));
  await page.route("**/api/factory/inventory/current-stock**", (route) => fulfill(route, [{
    skuId: "sku-flour",
    skuCode: "RAW-FLOUR",
    skuNameEn: "Flour Type 55",
    locationId: "location-kitchen-main",
    locationCode: "KITCHEN-MAIN",
    quantityG: 80000,
    currentWacPerG: 0.04,
    stockValue: 3200,
    earliestExpiry: "2026-08-15",
  }]));

  return state;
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

  test("labels every backend status and narrows the queue by status and search", async ({ page }) => {
    await page.goto("/dashboard/kitchen/requests");
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(3);

    // CLOSED and APPROVED_PARTIAL used to collapse into "Draft" / "Partially Fulfilled".
    await expect(rows.filter({ hasText: "KR-9003" })).toContainText("Closed");
    await expect(rows.filter({ hasText: "KR-9001" })).toContainText("Approved in full");
    await expect(page.getByText("Draft", { exact: true })).toHaveCount(0);

    const statusFilter = page.getByLabel("Status", { exact: true });
    await statusFilter.click();
    await page.getByRole("option", { name: "Closed", exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("KR-9003");

    await statusFilter.click();
    await page.getByRole("option", { name: "All", exact: true }).click();
    await expect(rows).toHaveCount(3);

    await page.getByLabel("Search requests").fill("KR-9002");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("KR-9002");

    await page.getByLabel("Search requests").fill("nothing-matches-this");
    await expect(page.getByText("No requests match the current filters")).toBeVisible();
  });

  test("redirects the retired new-request route onto the queue with the dialog open", async ({ page }) => {
    await page.goto("/dashboard/kitchen/new-request");
    await expect(page).toHaveURL(/\/dashboard\/kitchen\/requests\?new=1$/);

    const form = page.getByRole("dialog", { name: "New Kitchen Request" });
    await expect(form).toBeVisible();

    // Closing drops the flag, so a refresh or Back does not reopen the dialog.
    await page.keyboard.press("Escape");
    await expect(form).toHaveCount(0);
    await expect(page).toHaveURL(/\/dashboard\/kitchen\/requests$/);

    // Reaching the queue directly must not auto-open it.
    await page.goto("/dashboard/kitchen/requests");
    await expect(page.getByRole("heading", { name: "Kitchen Request Queue" })).toBeVisible();
    await expect(form).toHaveCount(0);
  });

  test("builds Kitchen Consumption from kitchen batch ingredients", async ({ page }) => {
    await page.goto("/dashboard/kitchen/consumption");
    const rows = page.locator("tbody tr");
    // 3 consumed ingredients from the Main Kitchen batch + 1 from Spices.
    // The un-consumed line and the whole Factory batch are excluded.
    await expect(rows).toHaveCount(4);
    await expect(page.getByText("ING-FACT")).toHaveCount(0);

    // Largest absolute variance leads the table.
    const over = rows.first();
    await expect(over).toContainText("Flour Type 55");
    await expect(over).toContainText("10,000 g");
    await expect(over).toContainText("12,500 g");
    await expect(over).toContainText("2,500 g");
    await expect(over).toContainText("Over plan");

    await expect(rows.filter({ hasText: "ING-UNDE" })).toContainText("Under plan");
    await expect(rows.filter({ hasText: "ING-ONPL" })).toContainText("On plan");
    // Spices batch resolves its own area rather than defaulting to Main Kitchen.
    await expect(rows.filter({ hasText: "ING-SPIC" })).toContainText("Spices");
  });

  test("derives Kitchen Alerts from blocked requests and batch deviations", async ({ page }) => {
    await page.goto("/dashboard/kitchen/alerts");
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(2);

    const deviation = rows.filter({ hasText: "Batch ingredient deviation not yet acknowledged" });
    await expect(deviation).toContainText("Critical");
    await expect(deviation).toContainText("Spices");
    await expect(deviation).toContainText("Kitchen Manager");

    // Submitted 8 days ago in the fixture — well past the critical wait threshold.
    const approval = rows.filter({ hasText: "Request blocked awaiting GM approval" });
    await expect(approval).toContainText("Critical");
    await expect(approval).toContainText("General Manager");

    // The Factory batch also has hasDeviation — it must not reach the kitchen queue.
    await expect(page.getByText("BATCH-FA")).toHaveCount(0);

    // Review links point at the screen that can action the alert.
    await expect(deviation.getByRole("link")).toHaveAttribute("href", "/dashboard/production/exceptions");
    await expect(approval.getByRole("link")).toHaveAttribute("href", "/dashboard/kitchen/requests");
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
        await statusFilter.focus();
        await statusFilter.press("Enter");
        await expect(page.getByRole("listbox")).toBeVisible();
        await page.keyboard.press("End");
        await page.keyboard.press("Enter");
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
