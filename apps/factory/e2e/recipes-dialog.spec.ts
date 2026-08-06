import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Route } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const workspaceRoot = path.resolve(__dirname, "../../..");
const recipesPagePath = "apps/factory/features/recipes/ui/recipes-page.tsx";

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
}

async function stubSession(page: Page, baseURL: string) {
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const session = {
    user: {
      id: "e2e-recipe-manager",
      name: "Recipe Manager",
      email: "recipe.manager@maharaja.test",
      role: "general_manager",
      permissions: [],
    },
    tokens: { accessToken: "e2e_recipe_popover_token", tokenType: "Bearer", expiresAt },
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

type RecipeStubState = {
  createBody: Record<string, unknown> | null;
  versionBody: Record<string, unknown> | null;
};

async function stubRecipesApi(page: Page): Promise<RecipeStubState> {
  const state: RecipeStubState = { createBody: null, versionBody: null };
  const now = "2026-07-22T09:00:00.000Z";
  const summaries: Array<Record<string, unknown>> = [{
    id: "recipe-cake",
    name: "Chocolate Cake",
    category: "Bakery",
    primaryRecipeFlag: true,
    isPublic: true,
    currentVersionId: "version-cake-1",
    versionCount: 1,
  }];
  const recipe: Record<string, unknown> = {
    id: "recipe-cake",
    name: "Chocolate Cake",
    category: "Bakery",
    primaryRecipeFlag: true,
    isPublic: true,
    currentVersionId: "version-cake-1",
    versions: [{
      id: "version-cake-1",
      versionNumber: 1,
      effectiveFrom: now,
      effectiveTo: null,
      isArchived: false,
      bomLines: [{
        id: "line-flour-1",
        ingredientItemId: "sku-flour",
        quantityPerUnit: 1.25,
        cookingLossFactor: 0.1,
        yieldAdjustmentFactor: 1,
        isPrimary: true,
      }],
    }],
  };

  await page.route("**/api/factory/recipes**", async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    const method = request.method();

    if (method === "GET" && pathname.endsWith("/recipes")) return fulfill(route, summaries);
    if (method === "GET" && pathname.endsWith("/recipes/recipe-cake")) return fulfill(route, recipe);

    if (method === "POST" && pathname.endsWith("/recipes")) {
      state.createBody = request.postDataJSON() as Record<string, unknown>;
      const created = {
        id: "recipe-soup",
        name: state.createBody.name,
        category: state.createBody.category,
        primaryRecipeFlag: false,
        isPublic: state.createBody.isPublic,
        currentVersionId: "version-soup-1",
        versions: [{
          id: "version-soup-1",
          versionNumber: 1,
          effectiveFrom: now,
          effectiveTo: null,
          isArchived: false,
          bomLines: state.createBody.bomLines,
        }],
      };
      summaries.push({
        id: created.id,
        name: created.name,
        category: created.category,
        primaryRecipeFlag: false,
        isPublic: created.isPublic,
        currentVersionId: created.currentVersionId,
        versionCount: 1,
      });
      return fulfill(route, created, 201);
    }

    if (method === "POST" && pathname.endsWith("/recipes/recipe-cake/versions")) {
      state.versionBody = request.postDataJSON() as Record<string, unknown>;
      const versions = recipe.versions as Array<Record<string, unknown>>;
      const previous = versions[0];
      previous.effectiveTo = now;
      const createdVersion = {
        id: "version-cake-2",
        versionNumber: 2,
        effectiveFrom: now,
        effectiveTo: null,
        isArchived: false,
        bomLines: (state.versionBody.bomLines as Array<Record<string, unknown>>).map((line, index) => ({
          id: `line-v2-${index + 1}`,
          ...line,
        })),
      };
      versions.unshift(createdVersion);
      recipe.currentVersionId = createdVersion.id;
      summaries[0].currentVersionId = createdVersion.id;
      summaries[0].versionCount = 2;
      return fulfill(route, createdVersion, 201);
    }

    if (method === "PUT" && pathname.endsWith("/recipes/recipe-cake/primary")) return fulfill(route, recipe);
    if (method === "POST" && pathname.endsWith("/recipes/recipe-cake/archive")) return fulfill(route, {});

    return fulfill(route, { message: `Unhandled recipe test route: ${method} ${pathname}` }, 500);
  });

  await page.route("**/api/factory/skus**", (route) => fulfill(route, [
    {
      id: "sku-flour",
      code: "RM-FLOUR",
      nameEn: "Flour",
      nameAr: "دقيق",
      classification: "Raw Material",
      unitOfMeasure: "kg",
      supplierId: null,
      supplierName: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "sku-tomato-soup",
      code: "FG-TOMATO-SOUP",
      nameEn: "Tomato Soup",
      nameAr: "شوربة طماطم",
      classification: "Finished",
      unitOfMeasure: "kg",
      supplierId: null,
      supplierName: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ]));

  return state;
}

async function prepareRecipes(page: Page, baseURL: string) {
  await stubSession(page, baseURL);
  return stubRecipesApi(page);
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(1);
}

test.describe("Recipes Dialog source contracts", () => {
  test("uses shared contextual workflows and no standalone creation or management card", () => {
    const source = fs.readFileSync(path.join(workspaceRoot, recipesPagePath), "utf8");

    expect(source).toContain("<WorkflowDialogContent");
    expect(source).toContain("<Dialog open={createOpen}");
    expect(source).not.toContain("<Popover");
    expect(source).toContain("actions={(");
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("selectedRecipeId");
    expect(source).not.toMatch(/<SectionCard[\s\S]*?title=\{t\("recipes\.createTitle"\)\}[\s\S]*?>/);
  });
});

test.describe("Recipes Dialog workflows", () => {
  test("creates a recipe from the header Dialog with validation, focus restoration, and no navigation", async ({ page, baseURL }) => {
    const state = await prepareRecipes(page, baseURL ?? "http://localhost:3000");
    await page.goto("/dashboard/production/recipes");

    const header = page.locator('[data-slot="page-header"]');
    const trigger = header.getByRole("button", { name: "Create Recipe" });
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute("data-variant", "default");
    await expect(page.getByRole("heading", { name: "Create Recipe" })).toHaveCount(0);
    const originalUrl = page.url();

    await trigger.click();
    let dialog = page.getByRole("dialog", { name: "Create Recipe" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Name" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    dialog = page.getByRole("dialog", { name: "Create Recipe" });
    await dialog.getByRole("button", { name: "Create Recipe", exact: true }).click();
    await expect(dialog.getByText("Recipe name is required.")).toBeVisible();
    await expect(dialog.getByText("Category is required.")).toBeVisible();

    await dialog.getByRole("textbox", { name: "Name" }).fill("Tomato Soup");
    await dialog.getByRole("textbox", { name: "Category" }).fill("Soup");
    await dialog.getByRole("combobox", { name: "Output SKU" }).click();
    await page.getByRole("option", { name: "FG-TOMATO-SOUP - Tomato Soup" }).click();
    await dialog.getByRole("combobox", { name: "Ingredient SKU 1" }).click();
    await page.getByRole("option", { name: "RM-FLOUR - Flour" }).click();
    await dialog.getByRole("spinbutton", { name: "Quantity per unit" }).fill("2.5");
    // Exactly one ingredient must be declared as the loss carrier before a recipe can be saved.
    await dialog.getByRole("radio", { name: "Loss carrier 1" }).check();
    await dialog.getByRole("button", { name: "Create Recipe", exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Recipe "Tomato Soup" created successfully.')).toBeVisible();
    await expect(page.getByRole("cell", { name: "Tomato Soup" })).toBeVisible();
    expect(page.url()).toBe(originalUrl);
    expect(state.createBody).toMatchObject({
      name: "Tomato Soup",
      category: "Soup",
      isPublic: false,
      outputSkuId: "sku-tomato-soup",
      bomLines: [{
        ingredientItemId: "sku-flour",
        quantityPerUnit: 2.5,
        isPrimary: true,
      }],
      expectedCookingLossFactor: 0,
      expectedFreezingLossFactor: 0,
    });
  });

  test("loads the selected recipe into an editable version Dialog and saves a successor version", async ({ page, baseURL }) => {
    const state = await prepareRecipes(page, baseURL ?? "http://localhost:3000");
    await page.goto("/dashboard/production/recipes");
    const originalUrl = page.url();
    const trigger = page.getByRole("button", { name: "Manage recipe versions" });

    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Manage recipe versions" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('[data-slot="dialog-description"]')).toHaveText("Chocolate Cake");
    const quantity = dialog.getByRole("spinbutton", { name: "Quantity per unit" });
    await expect(quantity).toHaveValue("1.25");
    await quantity.fill("1.75");
    await expect(dialog.getByRole("button", { name: "Save as new version" })).toBeEnabled();

    await injectAxe(page);
    await checkA11y(page, '[role="dialog"]', {
      detailedReport: true,
      detailedReportOptions: { html: true },
    });

    await dialog.getByRole("button", { name: "Save as new version" }).click();
    await expect(dialog.getByRole("cell", { name: "v2", exact: true })).toBeVisible();
    expect(state.versionBody).toMatchObject({
      bomLines: [{
        ingredientItemId: "sku-flour",
        quantityPerUnit: 1.75,
      }],
    });
    expect(page.url()).toBe(originalUrl);

    await dialog.getByRole("button", { name: "Close recipe management" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("keeps the contextual form within a mobile RTL viewport", async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.context().addCookies([{
      name: "maharaja-language",
      value: "ar",
      url: baseURL ?? "http://localhost:3000",
    }]);
    await prepareRecipes(page, baseURL ?? "http://localhost:3000");
    await page.goto("/dashboard/production/recipes");

    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.locator('[data-slot="page-header"]').getByRole("button", { name: "إنشاء وصفة" }).click();
    const dialog = page.getByRole("dialog", { name: "إنشاء وصفة" });
    await expect(dialog).toHaveAttribute("dir", "rtl");
    await expectNoHorizontalOverflow(page);
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  });
});
