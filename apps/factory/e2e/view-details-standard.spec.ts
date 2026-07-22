import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const workspaceRoot = path.resolve(__dirname, "../../..");

const adoptedRecordViews = [
  "apps/factory/features/alerts-monitoring/ui/alert-detail-page.tsx",
  "apps/factory/features/alerts-monitoring/ui/alerts-monitoring-page.tsx",
  "apps/factory/features/branch-distribution/ui/branch-queue-page.tsx",
  "apps/factory/features/employee-consumption/ui/consumption-approval-status-page.tsx",
  "apps/factory/features/general-manager/ui/general-manager-pages.tsx",
  "apps/factory/features/goods-receipts/ui/saved-receipt-page.tsx",
  "apps/factory/features/goods-receipts/ui/saved-receipts-page.tsx",
  "apps/factory/features/inventory-adjustment/ui/adjustment-approval-status-page.tsx",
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

test("the shared View Details abstraction owns the complete Popover composition", () => {
  const source = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/details-popover.tsx"), "utf8");

  expect(source).toContain("function ViewDetailsPopover");
  expect(source).toContain("<PopoverTrigger asChild>");
  expect(source).toContain("<DetailsPopoverContent data-view-details-popover");
  expect(source).toContain('state: "loading" | "empty" | "error"');
});

test("all current Factory record View surfaces consume ViewDetailsPopover", () => {
  for (const relative of adoptedRecordViews) {
    const source = fs.readFileSync(path.join(workspaceRoot, relative), "utf8");
    expect(source, relative).toContain("ViewDetailsPopover");
  }
});

test("Dead-Letter View uses the centered modal detail exception", () => {
  const source = fs.readFileSync(path.join(workspaceRoot, "apps/factory/features/admin-control/ui/dead-letters-page.tsx"), "utf8");
  const dialogSource = fs.readFileSync(path.join(workspaceRoot, "packages/ui/src/components/dialog.tsx"), "utf8");

  expect(source).toContain("<DialogTrigger asChild>");
  expect(source).toContain("<DialogContent");
  expect(source).toContain('data-testid="dead-letter-details-dialog"');
  expect(source).not.toContain("ViewDetailsPopover");
  expect(dialogSource).toContain("top-1/2 start-1/2");
  expect(dialogSource).toContain("-translate-y-1/2");
});

test("record-level table View actions cannot navigate or expand a page-specific surface", () => {
  const violations: string[] = [];

  for (const file of walk(path.join(workspaceRoot, "apps"))) {
    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    fs.readFileSync(file, "utf8").split(/\r?\n/).forEach((line, index) => {
      const recordView = line.includes("TableActionButton") && (
        /label=\{t\(\s*["'][^"']*\.view(?:[A-Z_]|["'])/.test(line) ||
        /label=\{t\(\s*`View \$\{/.test(line)
      );
      if (recordView && !line.includes("trigger={<TableActionButton") && !line.includes("data-record-view-trigger")) {
        violations.push(`${relative}:${index + 1}`);
      }
    });
  }

  expect(violations).toEqual([]);
});
