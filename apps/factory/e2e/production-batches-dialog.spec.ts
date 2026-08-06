import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Route } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const workspaceRoot = path.resolve(__dirname, "../../..");
const productionPagePath = "apps/factory/features/production-batches/ui/production-batches-page.tsx";

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
}

async function stubProductionSession(page: Page, baseURL: string) {
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const session = {
    user: {
      id: "e2e-production-manager",
      name: "Kitchen Manager",
      email: "kitchen.manager@maharaja.test",
      role: "kitchen_manager",
      permissions: ["attachments.manage"],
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
    roleId: "role-kitchen-manager",
    role: "KitchenManager",
    permissions: ["attachments.manage"],
    kitchenLocationId: "location-kitchen-main",
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => fulfill(route, []));
  // Resolving user names pulls the directory; unstubbed it reaches the real API, whose
  // 401 on the fake token trips handleUnauthorized() and redirects the test to /login.
  await page.route("**/api/factory/users/directory**", (route) => fulfill(route, []));
}

type ProductionStubState = {
  createBody: Record<string, unknown> | null;
  stageBodies: Record<string, unknown>[];
  consumed: boolean;
  acknowledged: boolean;
  acknowledgmentBody: { notes: string; attachmentIds: string[] } | null;
  finalized: boolean;
  createdId: string;
};

async function stubProductionApi(page: Page): Promise<ProductionStubState> {
  const state: ProductionStubState = {
    createBody: null,
    stageBodies: [],
    consumed: false,
    acknowledged: false,
    acknowledgmentBody: null,
    finalized: false,
    createdId: "22222222-2222-4222-8222-222222222222",
  };
  const now = "2026-07-22T09:00:00.000Z";
  const existingBatch: Record<string, unknown> = {
    id: "11111111-1111-4111-8111-111111111111",
    batchCode: "11111111-111",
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
    deviationAcknowledgedNotes: null,
    stages: [],
    ingredients: [],
  };
  const batches: Array<Record<string, unknown>> = [existingBatch];
  let createdBatch: Record<string, unknown> | null = null;
  let deviations: Array<Record<string, unknown>> = [];

  await page.route("**/api/factory/attachments", (route) => fulfill(route, {
    id: "attachment-scale-ticket",
    storageKey: "test/scale-ticket.png",
    fileName: "scale-ticket.png",
    contentType: "image/png",
    sizeBytes: 68,
    uploadedByUserId: "e2e-production-manager",
    uploadedAt: now,
  }, 201));

  await page.route("**/api/factory/production-batches**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const pathname = url.pathname;

    if (method === "POST" && pathname.endsWith("/production-batches")) {
      state.createBody = request.postDataJSON() as Record<string, unknown>;
      createdBatch = {
        id: state.createdId,
        batchCode: "22222222-222",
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
        deviationAcknowledgedNotes: null,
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
        tolerancePercent: 3,
        createdAt: now,
      }];
      return fulfill(route, createdBatch);
    }

    if (createdBatch && method === "POST" && pathname.endsWith(`/${state.createdId}/acknowledge-deviations`)) {
      state.acknowledged = true;
      const body = request.postDataJSON() as { notes: string; attachmentIds: string[] };
      state.acknowledgmentBody = body;
      createdBatch.deviationAcknowledgedAt = now;
      createdBatch.deviationAcknowledgedByUserId = "e2e-production-manager";
      createdBatch.deviationAcknowledgedNotes = body.notes;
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

  await page.route("**/api/factory/recipes**", (route) => fulfill(route, [
    {
      id: "recipe-cake",
      name: "Chocolate Cake",
      category: "Bakery",
      primaryRecipeFlag: true,
      isPublic: true,
      currentVersionId: "recipe-version-cake",
      outputSkuId: "sku-cake",
      versionCount: 3,
    },
    {
      id: "recipe-legacy",
      name: "Legacy Cake",
      category: "Bakery",
      primaryRecipeFlag: false,
      isPublic: true,
      currentVersionId: "recipe-version-legacy",
      outputSkuId: null,
      versionCount: 1,
    },
  ]));
  await page.route("**/api/factory/skus**", (route) => fulfill(route, [
    {
      id: "sku-cake",
      code: "FG-CAKE",
      nameEn: "Chocolate Cake",
      nameAr: "كعكة الشوكولاتة",
      classification: "Finished",
      unitOfMeasure: "g",
      supplierId: null,
      supplierName: null,
      deviationTolerancePercent: 10,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "sku-flour",
      code: "RM-FLOUR",
      nameEn: "Flour",
      nameAr: "دقيق",
      classification: "Raw",
      unitOfMeasure: "g",
      supplierId: null,
      supplierName: null,
      deviationTolerancePercent: 3,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ]));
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

test.describe("Production batch Dialog source contracts", () => {
  test("uses one workflow implementation behind the page-header primary action", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, productionPagePath), "utf8");
    const dialog = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/dialog.tsx"), "utf8");
    const workflowDialog = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/workflow-dialog.tsx"), "utf8");
    const stepper = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/workflow-stepper.tsx"), "utf8");

    expect(source.match(/const workflow =/g)).toHaveLength(1);
    expect(source).toContain('actions={!initialBatchId ? (');
    expect(source).toContain('<Dialog open={createOpen}');
    expect(source).not.toContain("<Popover");
    expect(source).toContain('{t("Create New Batch", "إنشاء دفعة جديدة")}');
    expect(source).toContain('{workflow}');
    expect(source).not.toContain('href="/dashboard/production/batches/new"');
    expect(source).not.toContain("router.push");
    expect(source).toContain('data-workflow-mode="resume"');
    expect(source).toContain('className="md:col-span-2"');
    expect(source).not.toContain("production.inputWeight");
    expect(dialog).toContain('size?: "default" | "sm" | "lg" | "xl"');
    expect(workflowDialog).toContain('size = "xl"');
    expect(workflowDialog).toContain('data-slot="workflow-dialog-body"');
    expect(stepper).toContain('data-slot="workflow-stepper"');
    expect(stepper).toContain('aria-current={active ? "step"');
  });
});

test.describe("Production batch Dialog interactions", () => {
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
    const notes = workflow.getByRole("textbox", { name: "Notes" });
    const [stageBox, quantityBox, notesBox] = await Promise.all([
      stage.boundingBox(),
      quantity.boundingBox(),
      notes.boundingBox(),
    ]);
    expect(stageBox).not.toBeNull();
    expect(quantityBox).not.toBeNull();
    expect(notesBox).not.toBeNull();
    expect(Math.abs(stageBox!.width - quantityBox!.width)).toBeLessThanOrEqual(1);
    expect(notesBox!.y).toBeGreaterThan(quantityBox!.y + quantityBox!.height);
    expect(notesBox!.width).toBeGreaterThan(quantityBox!.width * 1.5);

    await quantity.fill("3900");
    await notes.fill("Resumed after quality check");
    await workflow.getByRole("button", { name: "Add stage" }).click();
    await expect(workflow.getByText("Resumed after quality check", { exact: true })).toBeVisible();
    await expect.poll(() => state.stageBodies).toContainEqual(expect.objectContaining({
      stageName: "RECEIVING",
      quantityG: 3900,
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
    await page.getByRole("option", { name: "Legacy Cake — Bakery" }).click();
    await workflow.getByRole("combobox", { name: "Output SKU" }).click();
    await page.getByRole("option", { name: "FG-CAKE — Chocolate Cake" }).click();

    await workflow.getByRole("combobox", { name: "Recipe version" }).click();
    await page.getByRole("option", { name: "Chocolate Cake — Bakery" }).click();

    await workflow.getByRole("button", { name: "Close batch workflow" }).click();
    const discard = page.getByRole("dialog", { name: "Discard batch draft?" });
    await expect(discard).toBeVisible();
    await discard.getByRole("button", { name: "Keep editing" }).click();
    await expect(workflow).toBeVisible();

    await expect(workflow.getByLabel("Output SKU", { exact: true })).toContainText("FG-CAKE — Chocolate Cake");
    await workflow.getByRole("combobox", { name: "Output location" }).click();
    await page.getByRole("option", { name: "KITCHEN-MAIN — Main Kitchen" }).click();
    await workflow.getByRole("spinbutton", { name: "Planned output (g)" }).fill("5000");
    await expect(create).toBeEnabled();
    await create.click();

    // Feedback is published through the shared global notification manager, so
    // it lands in the toaster rather than inside the workflow body.
    await expect(
      page.locator("[data-sonner-toast]").filter({ hasText: "Production batch created" }),
    ).toBeVisible();
    await expect(stepper.locator('[aria-current="step"]')).toContainText("Record Stages");
    expect(page.url()).toBe(originalUrl);
    await expect.poll(() => state.createBody).toMatchObject({
      recipeVersionId: "recipe-version-cake",
      outputSkuId: "sku-cake",
      outputLocationId: "location-kitchen-main",
      plannedOutputQtyG: 5000,
    });

    await workflow.getByRole("spinbutton", { name: "Quantity (g)" }).fill("4800");
    await workflow.getByRole("button", { name: "Add stage" }).click();
    await expect(workflow.getByText("RECEIVING", { exact: true }).first()).toBeVisible();
    for (const [stage, quantity] of [
      ["PREPARATION", "4500"],
      ["COOKING", "4200"],
      ["FREEZING", "4000"],
    ] as const) {
      await workflow.getByRole("combobox", { name: "Stage" }).click();
      await page.getByRole("option", { name: stage, exact: true }).click();
      await workflow.getByRole("spinbutton", { name: "Quantity (g)" }).fill(quantity);
      await workflow.getByRole("button", { name: "Add stage" }).click();
      await expect(workflow.getByText(stage, { exact: true }).first()).toBeVisible();
    }
    await workflow.getByRole("button", { name: "Next" }).click();
    await expect(stepper.locator('[aria-current="step"]')).toContainText("Consume Ingredients");
    await workflow.getByRole("spinbutton", { name: "Actual weight for Flour" }).fill("3150");
    await workflow.getByRole("button", { name: "Consume Ingredients" }).click();

    await expect(stepper.locator('[aria-current="step"]')).toContainText("Deviations");
    await workflow.getByRole("textbox", { name: "Acknowledgment reason" }).fill("Reviewed against the scale ticket");
    await workflow.getByLabel("Supporting evidence").setInputFiles({
      name: "scale-ticket.png",
      mimeType: "image/png",
      buffer: Buffer.from("89504e470d0a1a0a", "hex"),
    });
    await workflow.getByRole("button", { name: "Submit explanation" }).click();
    await expect(stepper.locator('[aria-current="step"]')).toContainText("Finalize");
    await expect(page.getByText("Reviewed against the scale ticket")).toBeVisible();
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
    expect(state.acknowledgmentBody).toEqual({
      notes: "Reviewed against the scale ticket",
      attachmentIds: ["attachment-scale-ticket"],
    });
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
        const trigger = header.locator('[data-slot="dialog-trigger"]');
        const [headingBox, triggerBox] = await Promise.all([heading.boundingBox(), trigger.boundingBox()]);
        expect(headingBox).not.toBeNull();
        expect(triggerBox).not.toBeNull();
        if (viewport.width >= 768) {
          expect(direction === "ltr" ? triggerBox!.x > headingBox!.x : triggerBox!.x < headingBox!.x).toBe(true);
        }

        await trigger.click();
        const dialogPanel = page.locator('[data-slot="dialog-content"]');
        await expect(dialogPanel).toBeVisible();
        await expect(dialogPanel).toHaveAttribute("dir", direction);
        await expectNoHorizontalOverflow(page);
        const box = await dialogPanel.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);

        await page.keyboard.press("Tab");
        await expect(dialogPanel.locator(":focus")).toHaveCount(1);
        if (viewport.width === 390) {
          await injectAxe(page);
          await checkA11y(page, '[data-slot="dialog-content"]', {
            axeOptions: { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } },
            includedImpacts: ["serious", "critical"],
            detailedReport: true,
            detailedReportOptions: { html: false },
          });
        }
        await page.keyboard.press("Escape");
        await expect(dialogPanel).toHaveCount(0);
        await expect(trigger).toBeFocused();

        // Below the `sm` breakpoint the shared action cell collapses its row
        // buttons into the kebab menu, so reach the action through that first.
        const collapsed = viewport.width < 640;
        if (collapsed) {
          await page.locator('tbody [data-slot="table-row-actions-trigger"]').first().click();
          await expect(page.locator('[data-slot="table-row-actions-menu"]')).toBeVisible();
        }

        // Row triggers render through TableActionButton, whose own data-slot
        // wins over the Dialog trigger's when composed with `asChild`.
        const resumeTrigger = collapsed
          ? page.locator('[data-slot="table-row-actions-menu"] [data-slot="table-action-button"]').first()
          : page.locator('tbody [data-slot="table-action-button"]').first();
        await resumeTrigger.click();
        const resumeDialog = page.locator('[data-workflow-mode="resume"]');
        await expect(resumeDialog).toBeVisible();
        await expect(resumeDialog).toHaveAttribute("dir", direction);
        await expectNoHorizontalOverflow(page);
        const resumeBox = await resumeDialog.boundingBox();
        expect(resumeBox).not.toBeNull();
        expect(resumeBox!.x).toBeGreaterThanOrEqual(0);
        expect(resumeBox!.x + resumeBox!.width).toBeLessThanOrEqual(viewport.width);
        await expect(resumeDialog.getByRole("button", { name: direction === "rtl" ? "إغلاق سير عمل الدفعة" : "Close batch workflow" })).toBeEnabled();
        if (viewport.width === 390) {
          await checkA11y(page, '[data-workflow-mode="resume"]', {
            axeOptions: { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } },
            includedImpacts: ["serious", "critical"],
            detailedReport: true,
            detailedReportOptions: { html: false },
          });
        }
        await page.keyboard.press("Escape");
        await expect(resumeDialog).toHaveCount(0);
        await expect(resumeTrigger).toBeFocused();
      }
    }
  });
});
