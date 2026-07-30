import fs from "node:fs";
import path from "node:path";
import { expect, test, type Browser } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";

const workspaceRoot = path.resolve(__dirname, "../../..");
const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

const PAGES = [
  {
    name: "Distribution Queue",
    source: "apps/factory/features/kitchen-dispatch/ui/dispatch-queue-page.tsx",
    megaFilter: "apps/factory/features/kitchen-dispatch/ui/dispatch-mega-filter.tsx",
    route: "/dashboard/inventory/kitchen-dispatch-queue",
    contextFilter: "Kitchen filter",
    contextFilterKey: "kitchenDispatch.kitchenFilter",
    contextLabel: "Kitchen",
    cards: 1,
  },
  {
    name: "Branch Distribution",
    source: "apps/factory/features/branch-distribution/ui/branch-queue-page.tsx",
    megaFilter: "apps/factory/features/branch-distribution/ui/branch-mega-filter.tsx",
    route: "/dashboard/inventory/branch-direct-distribution-queue",
    contextFilter: "Branch filter",
    contextFilterKey: "branchDistribution.branchFilter",
    contextLabel: "Branch",
    cards: 1,
  },
] as const;

test.describe("Queue page layout contracts", () => {
  for (const page of PAGES) {
    test(`${page.name}: the header has no CTAs`, () => {
      const source = fs.readFileSync(path.join(workspaceRoot, page.source), "utf8");
      const header = source.slice(source.indexOf("<PageHeader"), source.indexOf("<Card>"));

      expect(header).not.toContain("actions=");
      expect(header).not.toContain("<Button");
      expect(header).not.toContain('href="/dashboard/inventory"');
    });

    test(`${page.name}: KPIs, summaries, and the filters card are gone`, () => {
      const source = fs.readFileSync(path.join(workspaceRoot, page.source), "utf8");

      expect(source).not.toContain("<MiniKpiGrid");
      expect(source).not.toContain("<MiniKpi ");
      expect(source).not.toContain("<SectionCard");
      expect(source).not.toContain("<SummaryGrid");
      // Tabs and stacked cards are replaced by one card.
      expect(source).not.toContain("<Tabs");
      expect(source).not.toContain("<TabsContent");
      expect(source).not.toContain("<TabsTrigger");
      expect(source.match(/<Card>/g) ?? []).toHaveLength(page.cards);
    });

    test(`${page.name}: the card header carries exactly two filters`, () => {
      const source = fs.readFileSync(path.join(workspaceRoot, page.source), "utf8");
      const start = source.indexOf("<CardHeaderFilters");
      const controls = source.slice(start, source.indexOf("</CardHeaderFilters>", start));

      expect(start).toBeGreaterThan(-1);
      expect(controls).toContain("columns={2}");
      // Filter 1 — the contextual dimension.
      expect(controls).toContain(page.contextFilterKey);
      // Filter 2 — the shared mega filter, and nothing else.
      expect(controls).toMatch(/<(?:Dispatch|Branch)MegaFilter/);
      expect(controls.match(/<FilterField\b/g) ?? []).toHaveLength(1);
    });

    test(`${page.name}: the mega filter reuses the shared component`, () => {
      const source = fs.readFileSync(path.join(workspaceRoot, page.megaFilter), "utf8");

      expect(source).toContain("<MegaFilter");
      expect(source).toContain("<MegaFilterSection");
      expect(source).toMatch(/\bfrom\s+"@maharaja\/ui"/);
      // No local re-implementation of the popover or its actions.
      expect(source).not.toContain("<Popover");
      expect(source).not.toContain("<PopoverContent");
      expect(source).not.toMatch(/function\s+MegaFilter\b/);
      // Values are staged and committed on Apply.
      expect(source).toContain("onApply");
      expect(source).toContain("onReset");
      // Shared form controls only.
      expect(source).not.toContain('type="checkbox"');
      // Search was removed from the mega filter.
      expect(source).not.toContain("SearchInput");
    });

    test(`${page.name}: the contextual dimension is not duplicated in the mega filter`, () => {
      const source = fs.readFileSync(path.join(workspaceRoot, page.megaFilter), "utf8");

      // No second control for the dimension the header already owns …
      expect(source).not.toContain(page.contextFilterKey);
      // … and it is excluded from the staged filter shape.
      const dimension = page.contextLabel === "Kitchen" ? "kitchen" : "branch";
      expect(source).toContain(`Omit<${page.contextLabel === "Kitchen" ? "DispatchQueueFilters" : "BranchQueueFilters"}, "${dimension}">`);
    });
  }

  test("both pages reuse one shared MegaFilter implementation", () => {
    const shared = fs.readFileSync(
      path.join(workspaceRoot, "packages/ui/src/components/mega-filter.tsx"),
      "utf8",
    );
    expect(shared).toContain("function MegaFilter");
    expect(shared).toContain('side="bottom"');

    const consumers = PAGES.map((page) =>
      fs.readFileSync(path.join(workspaceRoot, page.megaFilter), "utf8"),
    );
    for (const source of consumers) {
      expect(source).toContain("MegaFilter");
    }
  });
});

async function openQueue(
  browser: Browser,
  route: string,
  language: "en" | "ar" = "en",
  viewport = { width: 1440, height: 900 },
) {
  const context = await browser.newContext({ viewport });
  await context.addCookies([{ name: "maharaja-language", value: language, url: baseURL }]);
  const page = await context.newPage();
  await page.addInitScript((next) => window.localStorage.setItem("maharaja-language", next), language);
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.locator('button[type="submit"]:visible').click();
  await expect(page).toHaveURL(/\/dashboard\/inventory$/);
  await page.goto(route);
  return page;
}

test.describe("Queue pages behave after the refactor", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  for (const target of PAGES) {
    test(`${target.name}: shows one table and two header filters`, async ({ browser }) => {
      const page = await openQueue(browser, target.route);

      // Exactly one card and one table.
      await expect(page.getByRole("table")).toHaveCount(1);
      await expect(page.locator('[data-slot="card"]')).toHaveCount(1);
      await expect(page.locator('[data-slot="mini-kpi"]')).toHaveCount(0);
      await expect(page.getByRole("tablist")).toHaveCount(0);

      // No page-level CTAs beside the title.
      const header = page.locator('[data-slot="page-header"]');
      await expect(header.getByRole("button")).toHaveCount(0);
      await expect(header.getByRole("link")).toHaveCount(0);

      // Two header filters: the contextual select and the mega filter.
      const filters = page.locator('[data-slot="card-header-filters"]');
      await expect(filters).toBeVisible();
      await expect(filters.getByRole("combobox", { name: target.contextFilter })).toBeVisible();
      await expect(filters.locator('[data-slot="mega-filter-trigger"]')).toBeVisible();
      await expect(filters.locator("button")).toHaveCount(2);

      await page.context().close();
    });

    test(`${target.name}: the mega filter opens, applies, and resets`, async ({ browser }) => {
      const page = await openQueue(browser, target.route);
      const trigger = page.locator('[data-slot="mega-filter-trigger"]');

      await trigger.click();
      const panel = page.locator('[data-slot="mega-filter-content"]');
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute("data-side", "bottom");
      await expect(panel.getByRole("button", { name: "Apply filters" })).toBeVisible();
      await expect(panel.getByRole("button", { name: "Reset filters" })).toBeVisible();

      await injectAxe(page);
      await checkA11y(page, '[data-slot="mega-filter-content"]', {
        axeOptions: {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        },
      });

      // Search is no longer offered here.
      await expect(panel.getByRole("searchbox")).toHaveCount(0);

      // A refinement narrows the queue once applied.
      await panel.getByRole("checkbox").first().click();
      await panel.getByRole("button", { name: "Apply filters" }).click();
      await expect(panel).toHaveCount(0);
      await expect(trigger).toHaveAttribute("data-active-count", "1");

      await trigger.click();
      await panel.getByRole("button", { name: "Reset filters" }).click();
      await expect(trigger).not.toHaveAttribute("data-active-count", /.+/);

      await page.context().close();
    });

    test(`${target.name}: the contextual filter is keyboard operable`, async ({ browser }) => {
      const page = await openQueue(browser, target.route);
      const context = page.getByRole("combobox", { name: target.contextFilter });

      await context.focus();
      await expect(context).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("listbox")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toHaveCount(0);
      await expect(context).toBeFocused();

      await page.context().close();
    });

    for (const language of ["en", "ar"] as const) {
      test(`${target.name} · ${language}: filters sit opposite the title`, async ({ browser }) => {
        const page = await openQueue(browser, target.route, language);
        const header = page.locator('[data-layout="interactive"]').first();

        const geometry = await header.evaluate((element) => {
          const heading = element.querySelector<HTMLElement>('[data-slot="card-header-heading"]')!;
          const controls = element.querySelector<HTMLElement>('[data-slot="card-header-controls"]')!;
          const headingRect = heading.getBoundingClientRect();
          const controlsRect = controls.getBoundingClientRect();
          return {
            direction: getComputedStyle(element).direction,
            headingLeft: headingRect.left,
            headingRight: headingRect.right,
            headingCenterY: headingRect.top + headingRect.height / 2,
            controlsLeft: controlsRect.left,
            controlsRight: controlsRect.right,
            controlsCenterY: controlsRect.top + controlsRect.height / 2,
          };
        });

        expect(geometry.direction).toBe(language === "ar" ? "rtl" : "ltr");
        expect(Math.abs(geometry.headingCenterY - geometry.controlsCenterY)).toBeLessThan(3);
        if (language === "en") {
          expect(geometry.controlsLeft).toBeGreaterThan(geometry.headingLeft);
        } else {
          expect(geometry.controlsRight).toBeLessThan(geometry.headingRight);
        }

        await page.context().close();
      });
    }

    for (const viewport of [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      test(`${target.name}: stays overflow-safe at ${viewport.width}px`, async ({ browser }) => {
        const page = await openQueue(browser, target.route, "en", viewport);
        await expect(page.locator('[data-slot="mega-filter-trigger"]')).toBeVisible();

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(1);

        await page.context().close();
      });
    }
  }

  test("Distribution Queue switches request set from the mega filter", async ({ browser }) => {
    const page = await openQueue(browser, PAGES[0].route);

    // No tab group; the ready-to-dispatch set is shown first.
    await expect(page.getByRole("tablist")).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "Approved at" })).toBeVisible();

    await page.locator('[data-slot="mega-filter-trigger"]').click();
    const panel = page.locator('[data-slot="mega-filter-content"]');
    await panel.getByRole("combobox", { name: "Queue state" }).click();
    await page.getByRole("option", { name: "Awaiting kitchen confirmation" }).click();
    await panel.getByRole("button", { name: "Apply filters" }).click();

    // The single table now renders the dispatched set.
    await expect(page.getByRole("table")).toHaveCount(1);
    await expect(page.getByRole("columnheader", { name: "Dispatch voucher ID" })).toBeVisible();
    await expect(page.locator('[data-slot="mega-filter-trigger"]')).toHaveAttribute("data-active-count", "1");

    await page.context().close();
  });

  test("Branch Distribution shows a single table with no tabs", async ({ browser }) => {
    const page = await openQueue(browser, PAGES[1].route);
    await expect(page.getByRole("tablist")).toHaveCount(0);
    await expect(page.getByRole("table")).toHaveCount(1);
    await page.context().close();
  });
});
