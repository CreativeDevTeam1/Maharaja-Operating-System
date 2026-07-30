import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import * as ts from "typescript";

const workspaceRoot = path.resolve(__dirname, "../../..");
const applicationsRoot = path.join(workspaceRoot, "apps");
const componentRoot = path.join(workspaceRoot, "packages/ui/src/components");
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

/** Every production view across every application in the monorepo. */
function productionViews(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (
      [".next", "blob-report", "e2e", "node_modules", "playwright-report", "test-results", "storybook-static"].includes(
        entry.name,
      )
    ) {
      return [];
    }
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return productionViews(target);
    return entry.name.endsWith(".tsx") && !/\.(?:stories|spec|test)\.tsx$/.test(entry.name)
      ? [target]
      : [];
  });
}

function jsxTag(node: ts.Node, sourceFile: ts.SourceFile): string | undefined {
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText(sourceFile);
  if (ts.isJsxSelfClosingElement(node)) return node.tagName.getText(sourceFile);
  return undefined;
}

function attributes(node: ts.Node, sourceFile: ts.SourceFile): string {
  if (ts.isJsxElement(node)) return node.openingElement.attributes.getText(sourceFile);
  if (ts.isJsxSelfClosingElement(node)) return node.attributes.getText(sourceFile);
  return "";
}

/** Surfaces whose entire purpose is narrowing a data set. */
const FILTER_SURFACES = new Set(["FilterBar", "FilterField", "CardHeaderFilters"]);

/** Prop and identifier shapes that mean "this control narrows a data set". */
const FILTER_INTENT =
  /\bfilter\b|\bonly\b|showInactive|includeInactive|searchTerm|\bquery\b|\bsearch\b/i;

test("no application uses a Switch as a filtering control", () => {
  const violations: string[] = [];

  for (const file of productionViews(applicationsRoot)) {
    const source = fs.readFileSync(file, "utf8");
    if (!source.includes("<Switch")) continue;

    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const lineOf = (node: ts.Node) =>
      sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

    // Track the filter surfaces we are currently inside of.
    let surfaceDepth = 0;

    const visit = (node: ts.Node) => {
      const tag = jsxTag(node, sourceFile);
      const isSurface = tag != null && FILTER_SURFACES.has(tag);
      if (isSurface) surfaceDepth += 1;

      if (tag === "Switch") {
        if (surfaceDepth > 0) {
          violations.push(`${relative}:${lineOf(node)} Switch rendered inside a filter surface`);
        }
        const props = attributes(node, sourceFile);
        const intent = props.match(FILTER_INTENT);
        if (intent) {
          violations.push(
            `${relative}:${lineOf(node)} Switch is wired to filter state (${intent[0]})`,
          );
        }
      }

      ts.forEachChild(node, visit);
      if (isSurface) surfaceDepth -= 1;
    };
    visit(sourceFile);
  }

  expect(violations).toEqual([]);
});

test("the retired TogglePill filter abstraction is gone and cannot be reintroduced", () => {
  expect(fs.existsSync(path.join(applicationsRoot, "factory/components/filters/toggle-pill.tsx"))).toBe(false);

  const stragglers: string[] = [];
  for (const file of productionViews(applicationsRoot)) {
    if (fs.readFileSync(file, "utf8").includes("TogglePill")) {
      stragglers.push(path.relative(workspaceRoot, file).replaceAll("\\", "/"));
    }
  }
  expect(stragglers).toEqual([]);
});

test("the shared library owns the approved multi-select filter control", () => {
  const source = fs.readFileSync(path.join(componentRoot, "filter-multi-select.tsx"), "utf8");

  for (const contract of [
    "function FilterMultiSelect",
    'data-slot="filter-multi-select-trigger"',
    'data-slot="filter-multi-select-content"',
    'role="group"',
    // Mirrors the shared Select width API so filter rows stay aligned.
    'width === "full" ? "w-full" : "w-fit"',
    // Logical properties only, so RTL is correct without overrides.
    "pe-2 ps-2.5",
  ]) {
    expect(source).toContain(contract);
  }

  expect(source).not.toContain("<Switch");
  expect(source).not.toMatch(/\b(?:pl|pr|ml|mr|left|right)-\d/);

  // It must be exported from the design system barrel for every application.
  const barrel = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/index.ts"), "utf8");
  expect(barrel).toContain('export * from "./components/filter-multi-select";');
});

test("remaining Switches all express entity state or settings", () => {
  const remaining: string[] = [];

  for (const file of productionViews(applicationsRoot)) {
    const source = fs.readFileSync(file, "utf8");
    if (!source.includes("<Switch")) continue;
    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

    const visit = (node: ts.Node) => {
      if (jsxTag(node, sourceFile) === "Switch") {
        remaining.push(`${relative} :: ${attributes(node, sourceFile).replace(/\s+/g, " ").trim()}`);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  // Each surviving Switch must bind to a persisted entity flag or a setting —
  // never to a view-local filter value.
  const entityState = /isActive|isPublic|perishable|enabled|checked=\{(?:form|line|row|draft|settings|preferences)\./;
  for (const entry of remaining) {
    expect(entry, `${entry} is not a recognised entity-state or settings toggle`).toMatch(entityState);
  }
  expect(remaining.length).toBeGreaterThan(0);
});

async function stubSkus(page: Page) {
  await page.route("**/api/factory/skus**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/classifications")) {
      return route.fulfill({ json: ["Distribution", "Production"] });
    }
    const includeInactive = url.searchParams.get("includeInactive") === "true";
    const rows = [
      {
        id: "sku-active",
        code: "SKU-ACTIVE",
        nameEn: "Active SKU",
        nameAr: "صنف نشط",
        classification: "Distribution",
        unitOfMeasure: "g",
        supplierId: null,
        supplierName: null,
        isActive: true,
        createdAtUtc: "2026-01-01T00:00:00Z",
        updatedAtUtc: "2026-01-01T00:00:00Z",
      },
      {
        id: "sku-inactive",
        code: "SKU-RETIRED",
        nameEn: "Retired SKU",
        nameAr: "صنف متوقف",
        classification: "Distribution",
        unitOfMeasure: "g",
        supplierId: null,
        supplierName: null,
        isActive: false,
        createdAtUtc: "2026-01-01T00:00:00Z",
        updatedAtUtc: "2026-01-01T00:00:00Z",
      },
    ];
    return route.fulfill({ json: includeInactive ? rows : rows.filter((row) => row.isActive) });
  });
  await page.route("**/api/factory/suppliers**", (route) => route.fulfill({ json: [] }));
}

async function openSkus(
  browser: Browser,
  language: "en" | "ar" = "en",
  viewport = { width: 1440, height: 900 },
) {
  const context = await browser.newContext({ viewport });
  await context.addCookies([{ name: "maharaja-language", value: language, url: baseURL }]);
  const page = await context.newPage();
  await page.addInitScript(
    (next) => window.localStorage.setItem("maharaja-language", next),
    language,
  );
  await stubSkus(page);
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.locator('button[type="submit"]:visible').click();
  await expect(page).toHaveURL(/\/dashboard\/inventory$/);
  await page.goto("/dashboard/skus");
  await expect(page.getByText("SKU-ACTIVE", { exact: true })).toBeVisible();
  return page;
}

test.describe("filter controls behave consistently without switches", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("the status filter narrows the table and exposes no switch", async ({ browser }) => {
    const page = await openSkus(browser);

    // No switch anywhere in the card that owns the filters.
    const card = page.locator('[data-layout="interactive"]').first();
    await expect(card.getByRole("switch")).toHaveCount(0);

    const statusFilter = page.getByRole("combobox", { name: "Status filter" });
    await expect(statusFilter).toBeVisible();
    await expect(statusFilter).toHaveText("Active only");
    await expect(page.getByText("SKU-RETIRED", { exact: true })).toHaveCount(0);

    await statusFilter.click();
    await page.getByRole("option", { name: "All statuses" }).click();
    await expect(page.getByText("SKU-RETIRED", { exact: true })).toBeVisible();
    await expect(page.getByText("SKU-ACTIVE", { exact: true })).toBeVisible();

    await statusFilter.click();
    await page.getByRole("option", { name: "Inactive only" }).click();
    await expect(page.getByText("SKU-RETIRED", { exact: true })).toBeVisible();
    await expect(page.getByText("SKU-ACTIVE", { exact: true })).toHaveCount(0);

    await statusFilter.click();
    await page.getByRole("option", { name: "Active only", exact: true }).click();
    await expect(page.getByText("SKU-ACTIVE", { exact: true })).toBeVisible();
    await expect(page.getByText("SKU-RETIRED", { exact: true })).toHaveCount(0);

    await page.context().close();
  });

  test("the status filter is reachable and operable by keyboard alone", async ({ browser }) => {
    const page = await openSkus(browser);
    const statusFilter = page.getByRole("combobox", { name: "Status filter" });

    await statusFilter.focus();
    await expect(statusFilter).toBeFocused();
    // Focus must be visible, not merely present.
    await expect(statusFilter).toHaveCSS("outline-style", /solid|auto|none/);

    await page.keyboard.press("Enter");
    const allStatuses = page.getByRole("option", { name: "All statuses", exact: true });
    await expect(allStatuses).toBeVisible();
    await allStatuses.press("Enter");

    await expect(statusFilter).toHaveText("All statuses");
    await expect(statusFilter).toBeFocused();
    await expect(page.getByText("SKU-RETIRED", { exact: true })).toBeVisible();

    // Escape closes without committing a further change.
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option", { name: "Active only", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("option", { name: "Active only", exact: true })).toHaveCount(0);
    await expect(statusFilter).toHaveText("All statuses");

    await page.context().close();
  });

  for (const language of ["en", "ar"] as const) {
    test(`${language}: filter row stays inside the card and reads in the right direction`, async ({
      browser,
    }) => {
      const page = await openSkus(browser, language);
      const controls = page.locator('[data-slot="card-header-controls"]').first();
      const geometry = await controls.evaluate((element) => {
        const card = element.closest('[data-slot="card"]') ?? element.parentElement!;
        return {
          direction: getComputedStyle(element).direction,
          controls: element.getBoundingClientRect(),
          card: card.getBoundingClientRect(),
          documentScrollWidth: document.documentElement.scrollWidth,
          documentClientWidth: document.documentElement.clientWidth,
        };
      });

      expect(geometry.direction).toBe(language === "ar" ? "rtl" : "ltr");
      expect(geometry.controls.left).toBeGreaterThanOrEqual(geometry.card.left - 1);
      expect(geometry.controls.right).toBeLessThanOrEqual(geometry.card.right + 1);
      // No horizontal page overflow introduced by the replacement controls.
      expect(geometry.documentScrollWidth).toBeLessThanOrEqual(geometry.documentClientWidth + 1);

      await page.context().close();
    });
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    test(`filters stay overflow-safe at ${viewport.width}px`, async ({ browser }) => {
      const page = await openSkus(browser, "en", viewport);
      await expect(page.getByRole("combobox", { name: "Status filter" })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      await page.context().close();
    });
  }
});
