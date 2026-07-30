import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import * as ts from "typescript";

const workspaceRoot = path.resolve(__dirname, "../../..");
const factoryRoot = path.join(workspaceRoot, "apps/factory");
const password = process.env.FACTORY_E2E_PASSWORD ?? "";

function walk(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if ([".next", "blob-report", "e2e", "node_modules", "playwright-report", "test-results"].includes(entry.name)) return [];
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : entry.name.endsWith(".tsx") ? [target] : [];
  });
}

function jsxTag(node: ts.Node, sourceFile: ts.SourceFile): string | undefined {
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText(sourceFile);
  if (ts.isJsxSelfClosingElement(node)) return node.tagName.getText(sourceFile);
  return undefined;
}

function findAttribute(
  node: ts.JsxElement | ts.JsxSelfClosingElement,
  name: string,
) {
  const attributes = ts.isJsxElement(node)
    ? node.openingElement.attributes.properties
    : node.attributes.properties;
  return attributes.find(
    (attribute): attribute is ts.JsxAttribute =>
      ts.isJsxAttribute(attribute) && attribute.name.getText() === name,
  );
}

function numericAttribute(
  node: ts.JsxElement | ts.JsxSelfClosingElement,
  name: string,
) {
  const attribute = findAttribute(node, name);
  const expression =
    attribute?.initializer && ts.isJsxExpression(attribute.initializer)
      ? attribute.initializer.expression
      : undefined;
  return expression && ts.isNumericLiteral(expression)
    ? Number(expression.text)
    : undefined;
}

function nearestJsxTag(node: ts.Node, name: string, sourceFile: ts.SourceFile) {
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if (jsxTag(current, sourceFile) === name) return current;
    current = current.parent;
  }
  return undefined;
}

function descendantCount(
  root: ts.Node,
  predicate: (node: ts.Node) => boolean,
) {
  let count = 0;
  const visit = (node: ts.Node) => {
    if (predicate(node)) count += 1;
    ts.forEachChild(node, visit);
  };
  visit(root);
  return count;
}

test("the Design System owns the complete fixed-slot action-column contract", () => {
  const tableSource = fs.readFileSync(
    path.join(workspaceRoot, "packages/ui/src/components/table.tsx"),
    "utf8",
  );
  const buttonSource = fs.readFileSync(
    path.join(workspaceRoot, "packages/ui/src/components/button.tsx"),
    "utf8",
  );

  for (const contract of [
    "function TableActionButton",
    "function TableActionHead",
    "function TableActionCell",
    "type TableActionDefinition",
    'data-slot="table-action-button"',
    'data-slot="table-action-head"',
    'data-slot="table-action-cell"',
    "tableActionColumnWidth(actionCount)",
  ]) {
    expect(tableSource).toContain(contract);
  }

  expect(tableSource).toContain("<IconButton");
  expect(buttonSource).toContain("function IconButton");
  expect(buttonSource).toContain("aria-disabled={unavailable || undefined}");
  expect(buttonSource).toContain("if (isInteractionDisabled)");
  expect(buttonSource).toContain("<TooltipContent");
});

test("every Factory row action passes the shared static action-column audit", () => {
  const violations: string[] = [];

  for (const file of walk(factoryRoot)) {
    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    const source = fs.readFileSync(file, "utf8");
    if (source.includes("StickyActionsHead") || source.includes("StickyActionsCell")) {
      violations.push(`${relative}: legacy sticky action wrapper`);
    }
    if (!source.includes("<Table")) continue;

    const sourceFile = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const componentActionCounts = new Map<string, number>();

    const indexComponents = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name) {
        const count = descendantCount(
          node,
          (candidate) => jsxTag(candidate, sourceFile) === "TableActionButton",
        );
        if (count > 0) componentActionCounts.set(node.name.text, count);
      }
      ts.forEachChild(node, indexComponents);
    };
    indexComponents(sourceFile);

    const lineOf = (node: ts.Node) =>
      sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
    const visit = (node: ts.Node) => {
      const tag = jsxTag(node, sourceFile);

      if (
        (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) &&
        tag === "TableRow"
      ) {
        for (const eventName of ["onClick", "onKeyDown"]) {
          if (findAttribute(node, eventName)) {
            violations.push(
              `${relative}:${lineOf(node)} TableRow must not hide a row action in ${eventName}`,
            );
          }
        }
      }

      if (
        (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) &&
        tag === "TableActionButton"
      ) {
        if (!findAttribute(node, "label")) {
          violations.push(
            `${relative}:${lineOf(node)} TableActionButton needs a localized label`,
          );
        }
        if (
          ts.isJsxElement(node) &&
          node.children.some(
            (child) => ts.isJsxText(child) && child.text.trim().length > 0,
          )
        ) {
          violations.push(
            `${relative}:${lineOf(node)} TableActionButton must be icon-only`,
          );
        }
      }

      if (
        (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) &&
        (tag === "TableActionHead" || tag === "TableActionCell")
      ) {
        const actionCount = numericAttribute(node, "actionCount");
        if (!actionCount || actionCount < 1) {
          violations.push(
            `${relative}:${lineOf(node)} ${tag} needs a positive literal actionCount`,
          );
        }

        if (tag === "TableActionCell" && actionCount) {
          let renderedActions = 0;
          const countActions = (candidate: ts.Node) => {
            if (candidate !== node) {
              const candidateTag = jsxTag(candidate, sourceFile);
              if (candidateTag === "TableActionButton") {
                renderedActions += 1;
                return;
              }
              const componentCount = candidateTag
                ? componentActionCounts.get(candidateTag)
                : undefined;
              if (componentCount) {
                renderedActions += componentCount;
                return;
              }
            }
            ts.forEachChild(candidate, countActions);
          };
          ts.forEachChild(node, countActions);

          if (!findAttribute(node, "actions") && renderedActions !== actionCount) {
            violations.push(
              `${relative}:${lineOf(node)} declares ${actionCount} slots but renders ${renderedActions} action definitions`,
            );
          }

          const auditConditionals = (candidate: ts.Node) => {
            if (ts.isConditionalExpression(candidate)) {
              const yes = descendantCount(
                candidate.whenTrue,
                (child) => jsxTag(child, sourceFile) === "TableActionButton",
              );
              const no = descendantCount(
                candidate.whenFalse,
                (child) => jsxTag(child, sourceFile) === "TableActionButton",
              );
              if (yes !== no) {
                violations.push(
                  `${relative}:${lineOf(candidate)} conditional action branches reserve different slot counts`,
                );
              }
            }
            if (
              ts.isBinaryExpression(candidate) &&
              candidate.operatorToken.kind ===
                ts.SyntaxKind.AmpersandAmpersandToken &&
              descendantCount(
                candidate.right,
                (child) => jsxTag(child, sourceFile) === "TableActionButton",
              ) > 0
            ) {
              violations.push(
                `${relative}:${lineOf(candidate)} conditionally removes a table action`,
              );
            }
            ts.forEachChild(candidate, auditConditionals);
          };
          ts.forEachChild(node, auditConditionals);

          const ownerTable = nearestJsxTag(node, "Table", sourceFile);
          if (ownerTable) {
            const matchingHeads: number[] = [];
            const findHeads = (candidate: ts.Node) => {
              if (
                candidate !== ownerTable &&
                jsxTag(candidate, sourceFile) === "Table" &&
                nearestJsxTag(candidate, "Table", sourceFile) === ownerTable
              ) {
                return;
              }
              if (
                (ts.isJsxElement(candidate) ||
                  ts.isJsxSelfClosingElement(candidate)) &&
                jsxTag(candidate, sourceFile) === "TableActionHead"
              ) {
                const value = numericAttribute(candidate, "actionCount");
                if (value) matchingHeads.push(value);
              }
              ts.forEachChild(candidate, findHeads);
            };
            ts.forEachChild(ownerTable, findHeads);
            if (
              matchingHeads.length !== 1 ||
              matchingHeads[0] !== actionCount
            ) {
              violations.push(
                `${relative}:${lineOf(node)} action cell/header slot counts do not match`,
              );
            }
          }
        }
      }

      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  expect(violations).toEqual([]);
});

async function loginAsInventory(page: Page) {
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard\/inventory$/);
}

test.describe("shared action-column interaction and layout", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test.beforeEach(async ({ page }) => {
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
            code: "SKU-INACTIVE",
            nameEn: "Inactive SKU",
            nameAr: "صنف غير نشط",
            classification: "Production",
            unitOfMeasure: "g",
            supplierId: null,
            supplierName: null,
            isActive: false,
            createdAtUtc: "2026-01-01T00:00:00Z",
            updatedAtUtc: "2026-01-01T00:00:00Z",
          },
        ],
      });
    });
    await page.route("**/api/factory/suppliers**", (route) =>
      route.fulfill({ json: [] }),
    );
    await loginAsInventory(page);
  });

  test("keeps three icon slots aligned and exposes tooltips on hover and focus", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/dashboard/skus");
    await expect(page.getByText("SKU-ACTIVE", { exact: true })).toBeVisible();

    const head = page.locator('[data-slot="table-action-head"]');
    const cells = page.locator('[data-slot="table-action-cell"]');
    await expect(head).toHaveAttribute("data-action-count", "3");
    await expect(cells).toHaveCount(2);

    for (const cell of await cells.all()) {
      await expect(cell).toHaveAttribute("data-action-count", "3");
      await expect(
        cell.locator('[data-slot="table-action-button"]'),
      ).toHaveCount(3);
    }

    const geometry = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>(
        '[data-slot="table-action-head"]',
      )!;
      const cells = [
        ...document.querySelectorAll<HTMLElement>(
          '[data-slot="table-action-cell"]',
        ),
      ];
      return {
        headerWidth: header.getBoundingClientRect().width,
        cellWidths: cells.map((cell) => cell.getBoundingClientRect().width),
        buttons: [
          ...document.querySelectorAll<HTMLElement>(
            '[data-slot="table-action-button"]',
          ),
        ].map((button) => ({
          label: button.getAttribute("aria-label"),
          text: button.textContent?.trim() ?? "",
          width: button.getBoundingClientRect().width,
          height: button.getBoundingClientRect().height,
        })),
      };
    });
    for (const width of geometry.cellWidths) {
      expect(width).toBeCloseTo(geometry.headerWidth, 0);
    }
    for (const button of geometry.buttons) {
      expect(button.label).toBeTruthy();
      expect(button.text).toBe("");
      expect(button.width).toBeGreaterThanOrEqual(44);
      expect(button.height).toBeGreaterThanOrEqual(44);
    }

    const activeRow = page
      .locator('[data-slot="table-row"]')
      .filter({ hasText: "SKU-ACTIVE" });
    await activeRow.hover();
    const hoverBackground = await activeRow.evaluate((row) => {
      const actionCell = row.querySelector<HTMLElement>(
        '[data-slot="table-action-cell"]',
      )!;
      return {
        row: getComputedStyle(row).backgroundColor,
        action: getComputedStyle(actionCell).backgroundColor,
        position: getComputedStyle(actionCell).position,
        zIndex: getComputedStyle(actionCell).zIndex,
      };
    });
    expect(hoverBackground.row).not.toBe("rgba(0, 0, 0, 0)");
    expect(hoverBackground.action).not.toBe("rgba(0, 0, 0, 0)");
    expect(hoverBackground.position).toBe("sticky");
    expect(hoverBackground.zIndex).not.toBe("auto");

    const edit = cells.first().locator('[data-slot="table-action-button"]').first();
    await edit.hover();
    await expect(page.getByRole("tooltip")).toContainText(/edit/i);
    await page.keyboard.press("Escape");
    await edit.focus();
    await expect(page.getByRole("tooltip")).toContainText(/edit/i);

    const disabledActivate = cells
      .first()
      .locator('[data-slot="table-action-button"][aria-disabled="true"]')
      .first();
    await expect(disabledActivate).toBeVisible();
    await disabledActivate.focus();
    await expect(page.getByRole("tooltip", { name: "Activate SKU?" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
