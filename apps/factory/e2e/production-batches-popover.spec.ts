import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Route } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const workspaceRoot = path.resolve(__dirname, "../../..");
const productionPagePath = "apps/factory/features/production-batches/ui/production-batches-page.tsx";

/** Confirmations render in the application-scoped toast host, never inside the workflow dialog. */
function successNotifications(page: Page) {
  return page.getByRole("region", { name: "Success notifications" });
}

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
}

async function stubProductionSession(page: Page, baseURL: string) {
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const session = {
    user: {
      id: "e2e-production-manager",
      name: "Production Manager",
      email: "production.manager@maharaja.test",
      role: "general_manager",
      permissions: [],
    },
    tokens: { accessToken: "e2e_production_popover_token", tokenType: "Bearer", expiresAt },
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
    roleId: "role-general-manager",
    role: "GeneralManager",
    permissions: [],
    kitchenLocationId: null,
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => fulfill(route, []));
}

type ProductionStubState = {
  createBody: Record<string, unknown> | null;
  stageBodies: Record<string, unknown>[];
  consumed: boolean;
  acknowledged: boolean;
  finalized: boolean;
  createdId: string;
};

async function stubProductionApi(page: Page): Promise<ProductionStubState> {
  const state: ProductionStubState = {
    createBody: null,
    stageBodies: [],
    consumed: false,
    acknowledged: false,
    finalized: false,
    createdId: "22222222-2222-4222-8222-222222222222",
  };
  const now = "2026-07-22T09:00:00.000Z";
  const existingBatch: Record<string, unknown> = {
    id: "11111111-1111-4111-8111-111111111111",
    recipeVersionId: "recipe-version-cake",
    outputSkuId: "sku-cake",
    outputLocationId: "location-kitchen-main",
    plannedOutputQtyG: 4000,
    status: "IN_PROGRESS",
    startedAt: now,
    startedByUserId: "existing-user",
    finalizedAt: null,
    finalizedByUserId: null,
    effectiveCostPerG: null,
    hasDeviation: false,
    deviationAcknowledgedAt: null,
    deviationAcknowledgedByUserId: null,
    stages: [],
    ingredients: [{
      id: "ingredient-flour",
      ingredientSkuId: "sku-flour",
      plannedQuantityG: 3000,
      consumedQuantityG: null,
      costPerUnitG: null,
      finalQuantityG: null,
    }],
  };
  const batches: Array<Record<string, unknown>> = [existingBatch];
  let createdBatch: Record<string, unknown> | null = null;
  let deviations: Array<Record<string, unknown>> = [];

  await page.route("**/api/factory/production-batches**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const pathname = url.pathname;

    if (method === "POST" && pathname.endsWith("/production-batches")) {
      state.createBody = request.postDataJSON() as Record<string, unknown>;
      createdBatch = {
        id: state.createdId,
        recipeVersionId: "recipe-version-cake",
        outputSkuId: "sku-cake",
        outputLocationId: "location-kitchen-main",
        plannedOutputQtyG: 5000,
        status: "IN_PROGRESS",
        startedAt: now,
        startedByUserId: state.createBody.startedByUserId ?? "e2e-production-manager",
        finalizedAt: null,
        finalizedByUserId: null,
        effectiveCostPerG: 0.42,
        hasDeviation: false,
        deviationAcknowledgedAt: null,
        deviationAcknowledgedByUserId: null,
        stages: [],
        ingredients: [{
          id: "ingredient-flour",
          ingredientSkuId: "sku-flour",
          plannedQuantityG: 3000,
          consumedQuantityG: null,
          costPerUnitG: null,
          finalQuantityG: null,
        }],
      };
      batches.push(createdBatch);
      return fulfill(route, createdBatch, 201);
    }

    if (method === "GET" && pathname.endsWith("/production-batches")) return fulfill(route, batches);

    if (pathname.endsWith(`/${existingBatch.id}/cost`)) {
      return fulfill(route, { batchId: existingBatch.id, effectiveCostPerG: 0.4, totalInputCost: 1600, plannedOutputQtyG: 4000 });
    }
    if (pathname.endsWith(`/${existingBatch.id}/deviations`)) return fulfill(route, []);
    if (method === "POST" && pathname.endsWith(`/${existingBatch.id}/stages`)) {
      const body = request.postDataJSON() as Record<string, unknown>;
      state.stageBodies.push(body);
      const stages = existingBatch.stages as Array<Record<string, unknown>>;
      stages.push({
        id: `existing-stage-${stages.length + 1}`,
        stageName: body.stageName,
        quantityG: body.quantityG,
        recordedByUserId: "e2e-production-manager",
        recordedAt: now,
        notes: body.notes ?? null,
      });
      return fulfill(route, existingBatch);
    }
    if (method === "GET" && pathname.endsWith(`/${existingBatch.id}`)) return fulfill(route, existingBatch);

    if (createdBatch && pathname.endsWith(`/${state.createdId}/cost`)) {
      return fulfill(route, { batchId: state.createdId, effectiveCostPerG: 0.42, totalInputCost: 2100, plannedOutputQtyG: 5000 });
    }
    if (createdBatch && pathname.endsWith(`/${state.createdId}/deviations`)) return fulfill(route, deviations);

    if (createdBatch && method === "POST" && pathname.endsWith(`/${state.createdId}/stages`)) {
      const body = request.postDataJSON() as Record<string, unknown>;
      state.stageBodies.push(body);
      const stages = createdBatch.stages as Array<Record<string, unknown>>;
      stages.push({
        id: `stage-${stages.length + 1}`,
        stageName: body.stageName,
        quantityG: body.quantityG,
        recordedByUserId: "e2e-production-manager",
        recordedAt: now,
        notes: body.notes ?? null,
      });
      return fulfill(route, createdBatch);
    }

    if (createdBatch && method === "POST" && pathname.endsWith(`/${state.createdId}/consume`)) {
      state.consumed = true;
      createdBatch.hasDeviation = true;
      deviations = [{
        id: "deviation-1",
        ingredientSkuId: "sku-flour",
        expectedQtyG: 3000,
        actualQtyG: 3150,
        variancePercent: 5,
        createdAt: now,
      }];
      return fulfill(route, createdBatch);
    }

    if (createdBatch && method === "POST" && pathname.endsWith(`/${state.createdId}/acknowledge-deviations`)) {
      state.acknowledged = true;
      createdBatch.deviationAcknowledgedAt = now;
      createdBatch.deviationAcknowledgedByUserId = "e2e-production-manager";
      return fulfill(route, createdBatch);
    }

    if (createdBatch && method === "POST" && pathname.endsWith(`/${state.createdId}/finalize`)) {
      state.finalized = true;
      createdBatch.status = "FINALIZED";
      createdBatch.finalizedAt = now;
      createdBatch.finalizedByUserId = "e2e-production-manager";
      return fulfill(route, createdBatch);
    }

    if (createdBatch && method === "GET" && pathname.endsWith(`/${state.createdId}`)) return fulfill(route, createdBatch);

    return fulfill(route, { message: `Unhandled test route: ${method} ${pathname}` }, 500);
  });

  await page.route("**/api/factory/recipes**", (route) => fulfill(route, [{
    id: "recipe-cake",
    name: "Chocolate Cake",
    category: "Bakery",
    primaryRecipeFlag: true,
    isPublic: true,
    currentVersionId: "recipe-version-cake",
    versionCount: 3,
  }]));
  await page.route("**/api/factory/skus**", (route) => fulfill(route, [{
    id: "sku-cake",
    code: "FG-CAKE",
    nameEn: "Chocolate Cake",
    nameAr: "كعكة الشوكولاتة",
    classification: "Finished Good",
    unitOfMeasure: "g",
    supplierId: null,
    supplierName: null,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }]));
  await page.route("**/api/factory/locations**", (route) => {
    const type = new URL(route.request().url()).searchParams.get("type");
    return fulfill(route, type === "Kitchen" ? [{
      id: "location-kitchen-main",
      code: "KITCHEN-MAIN",
      nameEn: "Main Kitchen",
      nameAr: "المطبخ الرئيسي",
      type: "Kitchen",
      isActive: true,
      isDefault: true,
      address: null,
    }] : [{
      id: "location-factory-main",
      code: "FACTORY-MAIN",
      nameEn: "Main Inventory",
      nameAr: "المخزون الرئيسي",
      type: "Factory",
      isActive: true,
      isDefault: true,
      address: null,
    }]);
  });

  return state;
}

async function prepareProduction(page: Page, baseURL: string) {
  await stubProductionSession(page, baseURL);
  return stubProductionApi(page);
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(1);
}

test.describe("Production batch Popover source contracts", () => {
  test("uses one workflow implementation behind the page-header primary action", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, productionPagePath), "utf8");
    const popover = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/popover.tsx"), "utf8");
    const workflowPopover = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/workflow-popover.tsx"), "utf8");
    const stepper = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/workflow-stepper.tsx"), "utf8");

    expect(source.match(/const workflow =/g)).toHaveLength(1);
    expect(source).toContain('actions={!initialBatchId ? (');
    expect(source).toContain('<Popover modal open={createOpen}');
    expect(source).toContain('{t("Create New Batch", "إنشاء دفعة جديدة")}');
    expect(source).toContain('{workflow}');
    expect(source).not.toContain('href="/dashboard/production/batches/new"');
    expect(source).not.toContain("router.push");
    expect(source).toContain('data-workflow-mode="resume"');
    expect(source).toContain('className="md:col-span-2 xl:col-span-3"');
    expect(source.indexOf('production.inputWeight')).toBeLessThan(source.indexOf('<FieldBlock label={t("production.notes")}'));
    expect(popover).toContain('size?: "sm" | "md" | "lg" | "xl"');
    expect(workflowPopover).toContain('size = "xl"');
    expect(workflowPopover).toContain('data-slot="workflow-popover-body"');
    expect(stepper).toContain('data-slot="workflow-stepper"');
    expect(stepper).toContain('aria-current={active ? "step"');
  });
});

test.describe("Production batch Popover interactions", () => {
  test("resumes an existing batch in place with aligned controls and Notes last", async ({ page, baseURL }) => {
    const state = await prepareProduction(page, baseURL ?? "http://localhost:3000");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard/production/batches");
    const originalUrl = page.url();
    const resumeTrigger = page.getByRole("button", { name: "Resume" }).first();

    await resumeTrigger.click();
    const workflow = page.getByRole("dialog", { name: "Resume Production Batch" });
    await expect(workflow).toBeVisible();
    await expect(workflow.locator('[aria-current="step"]')).toContainText("Record Stages");
    expect(page.url()).toBe(originalUrl);

    const stage = workflow.getByRole("combobox", { name: "Stage" });
    const quantity = workflow.getByRole("spinbutton", { name: "Quantity (g)" });
    const inputWeight = workflow.getByRole("spinbutton", { name: "Input weight (g)" });
    const notes = workflow.getByRole("textbox", { name: "Notes" });
    const [stageBox, quantityBox, inputWeightBox, notesBox] = await Promise.all([
      stage.boundingBox(),
      quantity.boundingBox(),
      inputWeight.boundingBox(),
      notes.boundingBox(),
    ]);
    expect(stageBox).not.toBeNull();
    expect(quantityBox).not.toBeNull();
    expect(inputWeightBox).not.toBeNull();
    expect(notesBox).not.toBeNull();
    expect(Math.abs(stageBox!.width - quantityBox!.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(quantityBox!.width - inputWeightBox!.width)).toBeLessThanOrEqual(1);
    expect(notesBox!.y).toBeGreaterThan(inputWeightBox!.y + inputWeightBox!.height);
    expect(notesBox!.width).toBeGreaterThan(inputWeightBox!.width * 2);

    await quantity.fill("3900");
    await inputWeight.fill("4000");
    await notes.fill("Resumed after quality check");
    await workflow.getByRole("button", { name: "Add stage" }).click();
    await expect(workflow.getByText("Resumed after quality check", { exact: true })).toBeVisible();
    await expect.poll(() => state.stageBodies).toContainEqual(expect.objectContaining({
      stageName: "RECEIVING",
      quantityG: 3900,
      inputWeightG: 4000,
      notes: "Resumed after quality check",
    }));

    await expect(workflow.getByRole("button", { name: "Close batch workflow" })).toBeEnabled();
    await page.keyboard.press("Escape");
    await expect(workflow).toHaveCount(0);
    await expect(resumeTrigger).toBeFocused();
    expect(page.url()).toBe(originalUrl);
  });

  test("runs the existing five-step workflow and finalizes without leaving the page", async ({ page, baseURL }) => {
    const state = await prepareProduction(page, baseURL ?? "http://localhost:3000");
    await page.goto("/dashboard/production/batches");
    await expect(page.getByRole("heading", { name: "Production Batches" })).toBeVisible();
    const trigger = page.locator('[data-slot="page-header"]').getByRole("button", { name: "Create New Batch" });
    await expect(trigger).toHaveAttribute("data-variant", "default");
    const originalUrl = page.url();
    await trigger.click();

    const workflow = page.getByRole("dialog", { name: "Create New Batch" });
    await expect(workflow).toBeVisible();
    const stepper = workflow.locator('[data-slot="workflow-stepper"]');
    await expect(stepper.getByRole("listitem")).toHaveCount(5);
    await expect(stepper.locator('[aria-current="step"]')).toContainText("Create Batch");
    const create = workflow.getByRole("button", { name: "Create batch" });
    await expect(create).toBeDisabled();

    await workflow.getByRole("combobox", { name: "Recipe version" }).click();
    await page.getByRole("option", { name: "Chocolate Cake — Bakery" }).click();

    await workflow.getByRole("button", { name: "Close batch workflow" }).click();
    const discard = page.getByRole("dialog", { name: "Discard batch draft?" });
    await expect(discard).toBeVisible();
    await discard.getByRole("button", { name: "Keep editing" }).click();
    await expect(workflow).toBeVisible();

    await workflow.getByRole("combobox", { name: "Output SKU" }).click();
    await page.getByRole("option", { name: "FG-CAKE — Chocolate Cake" }).click();
    await workflow.getByRole("combobox", { name: "Output location" }).click();
    await page.getByRole("option", { name: "KITCHEN-MAIN — Main Kitchen" }).click();
    await workflow.getByRole("spinbutton", { name: "Planned output (g)" }).fill("5000");
    await expect(create).toBeEnabled();
    await create.click();

    // StatusBanner publishes into the global toast host, so confirmations land outside the
    // dialog rather than inside it.
    await expect(successNotifications(page).getByText("Production batch created", { exact: true })).toBeVisible();
    await expect(stepper.locator('[aria-current="step"]')).toContainText("Record Stages");
    expect(page.url()).toBe(originalUrl);
    await expect.poll(() => state.createBody).toMatchObject({
      recipeVersionId: "recipe-version-cake",
      outputSkuId: "sku-cake",
      outputLocationId: "location-kitchen-main",
      plannedOutputQtyG: 5000,
    });

    // Every stage is required before finalizing, and weight only ever falls between them.
    for (const [stage, quantity] of [["RECEIVING", "4800"], ["PREPARATION", "4700"], ["COOKING", "4600"], ["FREEZING", "4500"]] as const) {
      await workflow.getByRole("combobox", { name: "Stage" }).click();
      await page.getByRole("option", { name: stage, exact: true }).click();
      await workflow.getByRole("spinbutton", { name: "Quantity (g)" }).fill(quantity);
      await workflow.getByRole("button", { name: "Add stage" }).click();
      await expect(workflow.getByText(stage, { exact: true }).first()).toBeVisible();
    }
    await workflow.getByRole("button", { name: "Next" }).click();
    await expect(stepper.locator('[aria-current="step"]')).toContainText("Consume Ingredients");
    // The weigh-in table seeds each ingredient with what the recipe expects.
    await expect(workflow.getByRole("spinbutton", { name: /Actual weight/ })).toHaveValue("3000");
    await workflow.getByRole("button", { name: "Consume Ingredients" }).click();

    await expect(stepper.locator('[aria-current="step"]')).toContainText("Deviations");
    await workflow.getByRole("button", { name: "Acknowledge deviations" }).click();
    await expect(stepper.locator('[aria-current="step"]')).toContainText("Finalize");
    await workflow.getByRole("button", { name: "Finalize" }).click();
    const finalize = page.getByRole("dialog", { name: "Finalize" });
    await finalize.getByRole("button", { name: "Finalize" }).click();

    await expect(workflow).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(page.url()).toBe(originalUrl);
    await expect(page.getByText("22222222-222", { exact: true })).toBeVisible();
    expect(state.stageBodies).toHaveLength(4);
    expect(state.consumed).toBe(true);
    expect(state.acknowledged).toBe(true);
    expect(state.finalized).toBe(true);
  });

  test("keeps the header action and workflow responsive, accessible, and direction-aware", async ({ page, baseURL }) => {
    test.setTimeout(90_000);
    const appUrl = baseURL ?? "http://localhost:3000";
    await prepareProduction(page, appUrl);

    for (const direction of ["ltr", "rtl"] as const) {
      const language = direction === "rtl" ? "ar" : "en";
      await page.context().addCookies([{ name: "maharaja-language", value: language, url: appUrl }]);

      for (const viewport of [
        { width: 390, height: 844 },
        { width: 768, height: 1024 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto("/dashboard/production/batches");
        await expect(page.locator("html")).toHaveAttribute("dir", direction);
        const header = page.locator('[data-slot="page-header"]');
        const heading = header.getByRole("heading");
        const trigger = header.locator('[data-slot="popover-trigger"]');
        const [headingBox, triggerBox] = await Promise.all([heading.boundingBox(), trigger.boundingBox()]);
        expect(headingBox).not.toBeNull();
        expect(triggerBox).not.toBeNull();
        if (viewport.width >= 768) {
          expect(direction === "ltr" ? triggerBox!.x > headingBox!.x : triggerBox!.x < headingBox!.x).toBe(true);
        }

        await trigger.click();
        const popover = page.locator('[data-slot="popover-content"]');
        await expect(popover).toBeVisible();
        await expect(popover).toHaveAttribute("dir", direction);
        await expectNoHorizontalOverflow(page);
        const box = await popover.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);

        await page.keyboard.press("Tab");
        await expect(popover.locator(":focus")).toHaveCount(1);
        if (viewport.width === 390) {
          await injectAxe(page);
          await checkA11y(page, '[data-slot="popover-content"]', {
            axeOptions: { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } },
            includedImpacts: ["serious", "critical"],
            detailedReport: true,
            detailedReportOptions: { html: false },
          });
        }
        await page.keyboard.press("Escape");
        await expect(popover).toHaveCount(0);
        await expect(trigger).toBeFocused();

        // TableActionButton stamps its own data-slot over the one Radix passes to an asChild
        // trigger. This case runs in both directions, so match the slot rather than a label
        // that is localized.
        const resumeTrigger = page.locator('tbody [data-slot="table-action-button"]').first();
        await resumeTrigger.click();
        const resumePopover = page.locator('[data-workflow-mode="resume"]');
        await expect(resumePopover).toBeVisible();
        await expect(resumePopover).toHaveAttribute("dir", direction);
        await expectNoHorizontalOverflow(page);
        const resumeBox = await resumePopover.boundingBox();
        expect(resumeBox).not.toBeNull();
        expect(resumeBox!.x).toBeGreaterThanOrEqual(0);
        expect(resumeBox!.x + resumeBox!.width).toBeLessThanOrEqual(viewport.width);
        await expect(resumePopover.getByRole("button", { name: direction === "rtl" ? "إغلاق سير عمل الدفعة" : "Close batch workflow" })).toBeEnabled();
        if (viewport.width === 390) {
          await checkA11y(page, '[data-workflow-mode="resume"]', {
            axeOptions: { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } },
            includedImpacts: ["serious", "critical"],
            detailedReport: true,
            detailedReportOptions: { html: false },
          });
        }
        await page.keyboard.press("Escape");
        await expect(resumePopover).toHaveCount(0);
        await expect(resumeTrigger).toBeFocused();
      }
    }
  });
});
