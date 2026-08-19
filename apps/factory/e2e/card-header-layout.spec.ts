import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import * as ts from "typescript";

const workspaceRoot = path.resolve(__dirname, "../../..");
const factoryRoot = path.join(workspaceRoot, "apps/factory");
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

function walk(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (
      [".next", "blob-report", "e2e", "node_modules", "playwright-report", "test-results"].includes(
        entry.name,
      )
    ) {
      return [];
    }
    const target = path.join(directory, entry.name);
    return entry.isDirectory()
      ? walk(target)
      : entry.name.endsWith(".tsx")
        ? [target]
        : [];
  });
}

function jsxTag(node: ts.Node, sourceFile: ts.SourceFile): string | undefined {
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText(sourceFile);
  if (ts.isJsxSelfClosingElement(node)) return node.tagName.getText(sourceFile);
  return undefined;
}

function hasDescendant(
  root: ts.Node,
  sourceFile: ts.SourceFile,
  tagName: string,
) {
  let found = false;
  const visit = (node: ts.Node) => {
    if (node !== root && jsxTag(node, sourceFile) === tagName) {
      found = true;
      return;
    }
    if (!found) ts.forEachChild(node, visit);
  };
  ts.forEachChild(root, visit);
  return found;
}

test("the shared library owns card-header layout and sticky-row background contracts", () => {
  const cardSource = fs.readFileSync(
    path.join(workspaceRoot, "packages/ui/src/components/card.tsx"),
    "utf8",
  );
  const tableSource = fs.readFileSync(
    path.join(workspaceRoot, "packages/ui/src/components/table.tsx"),
    "utf8",
  );
  const globalStyles = fs.readFileSync(
    path.join(workspaceRoot, "packages/ui/src/styles/globals.css"),
    "utf8",
  );
  const factoryTones = fs.readFileSync(
    path.join(factoryRoot, "lib/tones.ts"),
    "utf8",
  );

  for (const contract of [
    "function CardHeaderLayout",
    "function CardHeaderControls",
    "function CardHeaderFilters",
    'data-layout="interactive"',
    'data-slot="card-header-heading"',
    'data-slot="card-header-controls"',
    "items-start gap-3 sm:min-w-48",
    'className="shrink-0 self-start"',
    "sm:flex-row",
    "sm:flex-nowrap",
    "sm:gap-4",
    "sm:ms-auto",
    "lg:flex-nowrap",
  ]) {
    expect(cardSource).toContain(contract);
  }
  expect(cardSource).not.toContain("@container/card-header");
  expect(cardSource).not.toContain("controlsClassName");

  expect(tableSource).toContain("[--table-row-surface:var(--table-row-background)]");
  expect(tableSource).toContain("!bg-[var(--table-row-surface)]");
  expect(tableSource).toContain('data-sticky-surface={sticky ? "opaque" : undefined}');
  expect(tableSource).toContain("!opacity-100");
  expect(tableSource).not.toContain("bg-inherit");
  expect(tableSource).not.toContain("overscroll-contain");
  expect(globalStyles).toContain(
    "--table-row-hover-background: color-mix(in oklab, var(--muted) 50%, var(--card));",
  );
  expect(factoryTones).toContain(
    "[--table-row-surface:color-mix(in_oklab,var(--danger)_4%,var(--card))]",
  );
  expect(factoryTones).not.toContain('bg-danger/[0.04] hover:bg-danger/[0.07]');
});

test("every Factory Card inherits the shared CardHeaderLayout", () => {
  const violations: string[] = [];

  for (const file of walk(factoryRoot)) {
    const source = fs.readFileSync(file, "utf8");
    if (!source.includes("<Card")) continue;

    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    const sourceFile = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const lineOf = (node: ts.Node) =>
      sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

    const visit = (node: ts.Node) => {
      const tag = jsxTag(node, sourceFile);
      if (tag === "CardHeader") {
        violations.push(
          `${relative}:${lineOf(node)} uses CardHeader directly instead of CardHeaderLayout`,
        );
      }
      if (
        tag === "Card" &&
        (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) &&
        !hasDescendant(node, sourceFile, "CardHeaderLayout")
      ) {
        violations.push(
          `${relative}:${lineOf(node)} Card does not inherit CardHeaderLayout`,
        );
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  const sectionCard = fs.readFileSync(
    path.join(factoryRoot, "components/cards/section-card.tsx"),
    "utf8",
  );
  expect(sectionCard).toContain("<CardHeaderLayout");
  expect(sectionCard).toContain("controls={headerActions}");
  expect(violations).toEqual([]);
});

async function stubSkus(page: Page) {
  await page.route("**/api/factory/skus**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/classifications")) {
      return route.fulfill({ json: ["Distribution", "Production"] });
    }
    return route.fulfill({
      json: [
        {
          id: "sku-active",
          code: "SKU-ACTIVE",
          nameEn: "Active SKU",
          nameAr: "\u0635\u0646\u0641 \u0646\u0634\u0637",
          classification: "Distribution",
          unitOfMeasure: "g",
          supplierId: null,
          supplierName: null,
          isActive: true,
          createdAtUtc: "2026-01-01T00:00:00Z",
          updatedAtUtc: "2026-01-01T00:00:00Z",
        },
      ],
    });
  });
  await page.route("**/api/factory/suppliers**", (route) =>
    route.fulfill({ json: [] }),
  );
}

async function openSkus(
  browser: Browser,
  language: "en" | "ar",
  viewport: { width: number; height: number },
) {
  const context = await browser.newContext({ viewport });
  await context.addCookies([
    { name: "maharaja-language", value: language, url: baseURL },
  ]);
  const page = await context.newPage();
  await page.addInitScript(
    (nextLanguage) =>
      window.localStorage.setItem("maharaja-language", nextLanguage),
    language,
  );
  await stubSkus(page);
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.locator('button[type="submit"]:visible').click();
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
  await page.goto("/dashboard/skus");
  await expect(page.getByText("SKU-ACTIVE", { exact: true })).toBeVisible();
  return page;
}

test.describe("responsive and bidirectional card-header layout", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  for (const language of ["en", "ar"] as const) {
    test(`${language}: keeps title and controls aligned on desktop`, async ({
      browser,
    }) => {
      const page = await openSkus(browser, language, {
        width: 1440,
        height: 900,
      });
      const geometry = await page
        .locator('[data-layout="interactive"]')
        .first()
        .evaluate((header) => {
          const heading = header.querySelector<HTMLElement>(
            '[data-slot="card-header-heading"]',
          )!;
          const controls = header.querySelector<HTMLElement>(
            '[data-slot="card-header-controls"]',
          )!;
          const headingRect = heading.getBoundingClientRect();
          const controlsRect = controls.getBoundingClientRect();
          const headerRect = header.getBoundingClientRect();
          const headerStyle = getComputedStyle(header);
          const headingStyle = getComputedStyle(heading);
          return {
            direction: headerStyle.direction,
            header: {
              left: headerRect.left,
              right: headerRect.right,
              width: headerRect.width,
              paddingInlineEnd: Number.parseFloat(headerStyle.paddingInlineEnd),
            },
            heading: {
              left: headingRect.left,
              right: headingRect.right,
              width: headingRect.width,
              centerY: headingRect.top + headingRect.height / 2,
              flexGrow: headingStyle.flexGrow,
            },
            controls: {
              left: controlsRect.left,
              right: controlsRect.right,
              centerY: controlsRect.top + controlsRect.height / 2,
            },
          };
        });

      expect(Math.abs(geometry.heading.centerY - geometry.controls.centerY)).toBeLessThan(3);
      expect(geometry.heading.flexGrow).toBe("0");
      expect(geometry.heading.width).toBeLessThanOrEqual(geometry.header.width * 0.45 + 1);
      if (language === "en") {
        expect(geometry.heading.left).toBeLessThan(geometry.controls.left);
        expect(geometry.controls.right).toBeCloseTo(
          geometry.header.right - geometry.header.paddingInlineEnd,
          0,
        );
      } else {
        expect(geometry.direction).toBe("rtl");
        expect(geometry.heading.right).toBeGreaterThan(geometry.controls.right);
        expect(geometry.controls.left).toBeCloseTo(
          geometry.header.left + geometry.header.paddingInlineEnd,
          0,
        );
      }
      await page.context().close();
    });
  }

  test("keeps one outer header row while tablet controls adapt internally", async ({
    browser,
  }) => {
    const page = await openSkus(browser, "en", {
      width: 768,
      height: 1024,
    });
    const geometry = await page
      .locator('[data-layout="interactive"]')
      .first()
      .evaluate((header) => {
        const heading = header.querySelector<HTMLElement>(
          '[data-slot="card-header-heading"]',
        )!;
        const controls = header.querySelector<HTMLElement>(
          '[data-slot="card-header-controls"]',
        )!;
        const headingRect = heading.getBoundingClientRect();
        const controlsRect = controls.getBoundingClientRect();
        const style = getComputedStyle(header);
        return {
          flexDirection: style.flexDirection,
          flexWrap: style.flexWrap,
          headingCenterY: headingRect.top + headingRect.height / 2,
          controlsCenterY: controlsRect.top + controlsRect.height / 2,
          scrollWidth: header.scrollWidth,
          clientWidth: header.clientWidth,
        };
      });

    expect(geometry.flexDirection).toBe("row");
    expect(geometry.flexWrap).toBe("nowrap");
    expect(
      Math.abs(geometry.headingCenterY - geometry.controlsCenterY),
    ).toBeLessThan(3);
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth);
    await page.context().close();
  });

  test("stacks controls below the title without overflow on mobile", async ({
    browser,
  }) => {
    const page = await openSkus(browser, "en", { width: 390, height: 844 });
    const geometry = await page
      .locator('[data-layout="interactive"]')
      .first()
      .evaluate((header) => {
        const heading = header.querySelector<HTMLElement>(
          '[data-slot="card-header-heading"]',
        )!;
        const controls = header.querySelector<HTMLElement>(
          '[data-slot="card-header-controls"]',
        )!;
        const headerRect = header.getBoundingClientRect();
        const headingRect = heading.getBoundingClientRect();
        const controlsRect = controls.getBoundingClientRect();
        return {
          headerWidth: headerRect.width,
          headingBottom: headingRect.bottom,
          controlsTop: controlsRect.top,
          controlsWidth: controlsRect.width,
          scrollWidth: header.scrollWidth,
          clientWidth: header.clientWidth,
        };
      });

    expect(geometry.controlsTop).toBeGreaterThanOrEqual(geometry.headingBottom);
    expect(geometry.controlsWidth).toBeGreaterThan(geometry.headerWidth * 0.8);
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth);

    const status = page.getByRole("combobox", { name: "Status filter" });
    await status.click();
    await page.getByRole("option", { name: "Inactive only", exact: true }).click();
    await expect(page.getByText("SKU-ACTIVE", { exact: true })).toBeHidden();
    await status.click();
    await page.getByRole("option", { name: "Active only", exact: true }).click();
    await expect(page.getByText("SKU-ACTIVE", { exact: true })).toBeVisible();
    await page.context().close();
  });
});
