import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const workspaceRoot = path.resolve(__dirname, "../../..");

const adoptedRecordViews = [
  "apps/factory/features/alerts-monitoring/ui/alert-detail-page.tsx",
  "apps/factory/features/alerts-monitoring/ui/alerts-monitoring-page.tsx",
  "apps/factory/features/branch-distribution/ui/branch-queue-page.tsx",
  "apps/factory/features/admin-control/ui/dead-letters-page.tsx",
  "apps/factory/features/employee-consumption/ui/consumption-approval-status-page.tsx",
  "apps/factory/features/general-manager/ui/general-manager-pages.tsx",
  "apps/factory/features/goods-receipts/ui/saved-receipt-page.tsx",
  "apps/factory/features/goods-receipts/ui/saved-receipts-page.tsx",
  "apps/factory/features/inventory-adjustment/ui/adjustment-approval-status-page.tsx",
  "apps/factory/features/inventory/ui/sections/documents.tsx",
  "apps/factory/features/inventory/ui/sections/current-stock.tsx",
  "apps/factory/features/kitchen-dispatch/ui/dispatch-queue-page.tsx",
  "apps/factory/features/kitchen-manager/ui/kitchen-manager-pages.tsx",
  "apps/factory/features/recipes/ui/recipes-page.tsx",
] as const;

function walk(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if ([".next", "e2e", "node_modules", "storybook-static"].includes(entry.name)) return [];
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : entry.name.endsWith(".tsx") ? [target] : [];
  });
}

test("the shared View Details abstraction owns the complete Dialog composition", () => {
  const source = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/details-dialog.tsx"), "utf8");

  expect(source).toContain("function ViewDetailsDialog");
  expect(source).toContain('<DialogTrigger asChild data-view-details-trigger="">');
  expect(source).toContain('data-view-details-dialog=""');
  expect(source).toContain("<Dialog open={open}");
  expect(source).toContain('state: "loading" | "empty" | "error"');
  expect(source).not.toContain("modal?: boolean");

  // Record views are modal Dialogs, never anchored Popovers.
  expect(source).not.toContain("<Popover");
  expect(source).not.toContain('from "#components/popover"');
  expect(source).not.toContain("collisionPadding");
  expect(source).not.toContain("sideOffset");
  for (const protectedBehavior of [
    "onCloseAutoFocus",
    "onEscapeKeyDown",
    "onFocusOutside",
    "onInteractOutside",
    "onOpenAutoFocus",
    "onPointerDownOutside",
    "role",
  ]) {
    expect(source).toContain(`| "${protectedBehavior}"`);
  }
  expect(source).not.toMatch(/export\s*\{[\s\S]*?\bDetailsPopoverContent\b/);
});

test("all current Factory record View surfaces consume ViewDetailsDialog", () => {
  for (const relative of adoptedRecordViews) {
    const source = fs.readFileSync(path.join(workspaceRoot, relative), "utf8");
    // Either the shared dialog directly, or a feature wrapper built on it
    // (e.g. AlertDetailsDialog) — never a page-local modal.
    expect(source, relative).toMatch(/\b\w*DetailsDialog\b/);
    expect(source, relative).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    expect(source, relative).not.toMatch(/\bfunction\s+ViewDetailsDialog\b|\bconst\s+ViewDetailsDialog\b/);
  }

  // Any feature wrapper must itself be built on the shared dialog.
  for (const wrapper of ["apps/factory/features/alerts-monitoring/ui/alert-details-dialog.tsx"]) {
    const source = fs.readFileSync(path.join(workspaceRoot, wrapper), "utf8");
    expect(source, wrapper).toContain("<ViewDetailsDialog");
    expect(source, wrapper).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    expect(source, wrapper).not.toContain("<DialogContent");
    expect(source, wrapper).not.toContain("<PopoverContent");
  }
});

test("Dead-Letter inspection uses the shared record View Dialog and its async states", () => {
  const source = fs.readFileSync(path.join(workspaceRoot, "apps/factory/features/admin-control/ui/dead-letters-page.tsx"), "utf8");

  expect(source).toContain("<ViewDetailsDialog");
  expect(source).toContain('data-testid="dead-letter-details-dialog"');
  expect(source).toContain('<DetailsDialogState state="loading"');
  expect(source).toContain('state="error"');
  // The page must consume the shared abstraction, not compose a Dialog itself.
  expect(source).not.toContain("<DialogTrigger");
  expect(source).not.toContain("<DialogContent");
  expect(source).not.toContain("<PopoverContent");
});

test("record-level View actions cannot navigate or expand a page-specific surface", () => {
  const violations: string[] = [];

  for (const file of walk(path.join(workspaceRoot, "apps"))) {
    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    const source = fs.readFileSync(file, "utf8");

    // The owner is the shared ViewDetailsDialog or a feature wrapper built on
    // it (any `<SomethingDetailsDialog>`), so a module can compose a richer
    // detail view without re-implementing the modal.
    function lastIndexOfPattern(pattern: RegExp, matchIndex: number) {
      let found = -1;
      for (const hit of source.slice(0, matchIndex).matchAll(pattern)) {
        found = hit.index ?? found;
      }
      return found;
    }

    function validateSharedTrigger(match: RegExpMatchArray) {
      const matchIndex = match.index ?? 0;
      const prefix = source.slice(Math.max(0, matchIndex - 160), matchIndex);
      const viewDetailsStart = lastIndexOfPattern(/<\w*DetailsDialog\b/g, matchIndex);
      const viewDetailsEnd = lastIndexOfPattern(/<\/\w*DetailsDialog>/g, matchIndex);
      const isSharedTrigger =
        viewDetailsStart > viewDetailsEnd &&
        /trigger=\{\s*(?:\(\s*)?$/.test(prefix);

      if (!isSharedTrigger) {
        violations.push(`${relative}:${source.slice(0, matchIndex).split(/\r?\n/).length}`);
      }
    }

    for (const match of source.matchAll(/<TableActionButton\b[\s\S]*?<\/TableActionButton>/g)) {
      const recordView =
        /<(?:Eye|EyeIcon)\b/.test(match[0]) ||
        /\blabel=\{t\(\s*["'][^"']*\.view(?:[A-Z_][^"']*)?["']/.test(match[0]) ||
        /\blabel=\{t\(\s*`View \$\{/.test(match[0]);
      if (!recordView) continue;

      validateSharedTrigger(match);
    }

    for (const match of source.matchAll(/<Button\b[\s\S]*?<\/Button>/g)) {
      const recordView =
        /t\(\s*["'][^"']*\.view(?!All)(?:[A-Z_][^"']*)?["']/.test(match[0]) ||
        />\s*View(?:\s+details)?\s*</i.test(match[0]);
      if (!recordView) continue;

      validateSharedTrigger(match);
    }
  }

  expect(violations).toEqual([]);
});

test("Current Stock View no longer navigates or renders an inline details card", () => {
  const section = fs.readFileSync(path.join(workspaceRoot, "apps/factory/features/inventory/ui/sections/current-stock.tsx"), "utf8");
  const page = fs.readFileSync(path.join(workspaceRoot, "apps/factory/features/inventory/ui/inventory-data-page.tsx"), "utf8");

  expect(section).toContain("<ViewDetailsDialog");
  expect(section).toContain('label={t("inventory.viewStockDetails")}');
  expect(section).toContain("<DetailsDialogGrid>");
  expect(section).not.toContain("onRowOpen");
  expect(page).not.toContain("selectedStock");
  expect(page).not.toContain("stockSku ===");
  expect(page).not.toContain("stockLocation ===");
  expect(page).not.toContain("inventoryData.stockDetailDescription");
});

test("Finance failure View uses the Popover while View-all collection actions use explicit routes", () => {
  const source = fs.readFileSync(path.join(workspaceRoot, "apps/factory/features/inventory/ui/sections/documents.tsx"), "utf8");

  expect(source).toContain("<ViewDetailsDialog");
  expect(source).toContain('t("inventory.viewFailedSend")');
  expect(source).toContain("<DetailsDialogState");
  expect(source).toContain("financeFailures.map");
  for (const tab of ["invoices", "vouchers", "movements", "ledgers"]) {
    expect(source).toContain(`actionHref="/dashboard/inventory/documents-finance-status?tab=${tab}"`);
  }
});
