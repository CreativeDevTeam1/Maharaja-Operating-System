import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import * as ts from "typescript";

const workspaceRoot = path.resolve(__dirname, "../../..");
const applicationsRoot = path.join(workspaceRoot, "apps");
const componentRoot = path.join(workspaceRoot, "packages/ui/src/components");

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

/** Content that makes a surface a full modal experience rather than a hint. */
const MODAL_CONTENT = new Set([
  "form",
  "FormGrid",
  "FieldBlock",
  "DetailsDialogGrid",
  "DetailsDialogSection",
  "PermissionChecklist",
  "PermissionMatrix",
  "WorkflowStepper",
]);

function descendantTags(root: ts.Node, sourceFile: ts.SourceFile): Set<string> {
  const found = new Set<string>();
  const visit = (node: ts.Node) => {
    if (node !== root) {
      const tag = jsxTag(node, sourceFile);
      if (tag) found.add(tag);
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(root, visit);
  return found;
}

test("no application uses a Popover as a modal form, detail view, or workflow", () => {
  const violations: string[] = [];

  for (const file of productionViews(applicationsRoot)) {
    const source = fs.readFileSync(file, "utf8");
    if (!source.includes("<PopoverContent")) continue;

    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const lineOf = (node: ts.Node) =>
      sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

    const visit = (node: ts.Node) => {
      if (jsxTag(node, sourceFile) === "PopoverContent") {
        const props = attributes(node, sourceFile);
        const children = descendantTags(node, sourceFile);

        // Claiming dialog semantics means it should be a Dialog.
        if (/\brole=["']dialog["']/.test(props) || /\baria-modal=/.test(props)) {
          violations.push(`${relative}:${lineOf(node)} Popover claims dialog semantics`);
        }
        // Large sizes are reserved for modal surfaces.
        if (/\bsize=["'](?:lg|xl)["']/.test(props)) {
          violations.push(`${relative}:${lineOf(node)} Popover uses a modal-scale size`);
        }
        const modal = [...children].filter((tag) => MODAL_CONTENT.has(tag));
        if (modal.length > 0) {
          violations.push(
            `${relative}:${lineOf(node)} Popover hosts modal content (${modal.join(", ")})`,
          );
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  expect(violations).toEqual([]);
});

test("the retired Popover-based modal shells are gone and cannot be reintroduced", () => {
  for (const retired of [
    "packages/ui/src/components/details-popover.tsx",
    "packages/ui/src/components/workflow-popover.tsx",
    "apps/factory/features/kitchen-manager/ui/create-kitchen-request-popover.tsx",
  ]) {
    expect(fs.existsSync(path.join(workspaceRoot, retired)), retired).toBe(false);
  }

  const stragglers: string[] = [];
  for (const file of productionViews(applicationsRoot)) {
    const source = fs.readFileSync(file, "utf8");
    if (/\bViewDetailsPopover\b|\bWorkflowPopoverContent\b|\bDetailsPopover(?:Grid|Item|Section|State)\b/.test(source)) {
      stragglers.push(path.relative(workspaceRoot, file).replaceAll("\\", "/"));
    }
  }
  expect(stragglers).toEqual([]);
});

test("the shared modal shells are built on the Design System Dialog", () => {
  for (const shell of ["details-dialog.tsx", "workflow-dialog.tsx"]) {
    const source = fs.readFileSync(path.join(componentRoot, shell), "utf8");
    expect(source, shell).toContain('from "#components/dialog"');
    expect(source, shell).not.toContain('from "#components/popover"');
    expect(source, shell).not.toContain("<Popover");
    // Logical properties only, so RTL needs no per-page overrides.
    expect(source, shell).not.toMatch(/\b(?:pl|pr|ml|mr)-\d/);
  }
});

test("the shared Dialog is centered, focus-trapped, blocks the background, and supports RTL", () => {
  const source = fs.readFileSync(path.join(componentRoot, "dialog.tsx"), "utf8");

  // Centered in both directions.
  expect(source).toContain("fixed top-1/2 start-1/2");
  expect(source).toContain("-translate-x-1/2");
  expect(source).toContain("rtl:translate-x-1/2");
  expect(source).toContain("-translate-y-1/2");

  // A background-blocking overlay is always rendered with the content.
  expect(source).toContain("function DialogOverlay");
  expect(source).toMatch(/<DialogPortal>\s*<DialogOverlay \/>/);
  expect(source).toContain("fixed inset-0");

  // Shared motion presets, never local timing.
  expect(source).toContain("duration-motion-fast");
  expect(source).toContain("data-open:motion-enter");
  expect(source).toContain("data-closed:motion-exit");

  // The full shared width scale used by confirmations, details, and workflows.
  expect(source).toContain('size?: "default" | "sm" | "lg" | "xl"');
  expect(source).toContain("data-[size=lg]:sm:max-w-2xl");
  expect(source).toContain("data-[size=xl]:sm:max-w-5xl");
});

test("every record View and workflow surface consumes a shared Dialog shell", () => {
  const consumers: string[] = [];

  for (const file of productionViews(applicationsRoot)) {
    const source = fs.readFileSync(file, "utf8");
    if (!/\bViewDetailsDialog\b|\bWorkflowDialogContent\b/.test(source)) continue;
    const relative = path.relative(workspaceRoot, file).replaceAll("\\", "/");
    consumers.push(relative);

    // Shells come from the Design System; no local re-implementations.
    expect(source, relative).toMatch(/\bfrom\s+"@maharaja\/ui"/);
    expect(source, relative).not.toMatch(
      /\bfunction\s+(?:ViewDetailsDialog|WorkflowDialogContent)\b|\bconst\s+(?:ViewDetailsDialog|WorkflowDialogContent)\b/,
    );
  }

  // Guards against the whole suite silently passing on an empty set.
  expect(consumers.length).toBeGreaterThan(10);
});
