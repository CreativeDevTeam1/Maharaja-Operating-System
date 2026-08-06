import { expect, test, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const generalManagerUsername = process.env.FACTORY_E2E_GM_USERNAME ?? "gm";

async function loginAs(page: Page, username: string, home: RegExp = /\/dashboard(?:\/|$)/) {
  await page.goto("/login");
  await page.locator("#email:visible").fill(username);
  await page.locator("#password:visible").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(home);
}

async function expectNoPageHorizontalOverflow(page: Page) {
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const root = document.documentElement;
        const body = document.body;
        return Math.max(root.scrollWidth, body.scrollWidth) - root.clientWidth;
      }),
    )
    .toBeLessThanOrEqual(1);
}

async function expectTableActionsAreTouchSafe(page: Page, emptyState: RegExp) {
  const actionBoxes = await page.locator("td.sticky a, td.sticky button").evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        label: element.getAttribute("aria-label") ?? element.textContent?.trim() ?? element.tagName,
        height: rect.height,
        width: rect.width,
      };
    }),
  );

  if (actionBoxes.length === 0) {
    await expect(page.getByText(emptyState)).toBeVisible();
    return;
  }

  for (const box of actionBoxes) {
    expect.soft(box.width, `${box.label} width`).toBeGreaterThanOrEqual(44);
    expect.soft(box.height, `${box.label} height`).toBeGreaterThanOrEqual(44);
  }
}

test.describe("Milestone 15 responsive validation", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the dedicated role accounts.");

  test("dashboard KPI grid has no page overflow at tablet and desktop breakpoints", async ({ page }) => {
    await loginAs(page, generalManagerUsername);

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/dashboard");
      await expect(page.getByText("SLA breaches", { exact: true })).toBeVisible();
      await expect(page.getByText("Pending approvals", { exact: true })).toBeVisible();
      await expectNoPageHorizontalOverflow(page);
    }
  });

  test("tables scroll internally and table actions meet tablet touch target size", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await loginAs(page, "inventory", /\/dashboard(?:\/inventory)?$/);

    await page.goto("/dashboard/inventory/documents-finance-status");
    await expect(page.getByRole("heading", { name: "Finance Export Status" })).toBeVisible();
    await expect(page.locator('[data-slot="table-container"]').first()).toBeVisible();
    await expectNoPageHorizontalOverflow(page);
    await expectTableActionsAreTouchSafe(page, /Showing 0 of 0 invoices\./i);

    await page.goto("/dashboard/inventory/alerts-monitoring");
    await expect(page.getByRole("heading", { name: "Alerts & Monitoring" })).toBeVisible();
    await expect(page.locator('[data-slot="table-container"]').first()).toBeVisible();
    await expectNoPageHorizontalOverflow(page);
  });

  test("goods receipt form stacks on narrow viewports and preserves draft values across orientation change", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await loginAs(page, "inventory", /\/dashboard(?:\/inventory)?$/);
    await page.goto("/dashboard/inventory/new-goods-receipt");

    // The form lives in the shared dialog, opened from the empty state.
    await page.getByRole("button", { name: "Add New Line" }).click();
    const form = page.getByRole("dialog", { name: "Add New Line" });
    await expect(form).toBeVisible();

    const first = form.getByRole("combobox", { name: "Supplier dropdown" }).first();
    const second = form.getByRole("combobox").nth(1);
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();

    const firstBox = await first.boundingBox();
    const secondBox = await second.boundingBox();
    expect(firstBox).not.toBeNull();
    expect(secondBox).not.toBeNull();
    expect(secondBox!.y).toBeGreaterThan(firstBox!.y + firstBox!.height);

    const quantity = form.getByRole("spinbutton").first();
    await quantity.fill("1234");
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(quantity).toHaveValue("1234");
    await expectNoPageHorizontalOverflow(page);

    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(quantity).toHaveValue("1234");
    await expectNoPageHorizontalOverflow(page);
  });

  test("Arabic tablet layout and long table content do not create page-level overflow", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await loginAs(page, "inventory", /\/dashboard(?:\/inventory)?$/);
    await page.evaluate(() => {
      window.localStorage.setItem("maharaja-language", "ar");
      document.cookie = "maharaja-language=ar; path=/; max-age=31536000; samesite=lax";
    });

    await page.goto("/dashboard/inventory");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await expectNoPageHorizontalOverflow(page);
  });

  test("Kitchen Operations stays overflow-safe at every supported breakpoint", async ({ page }) => {
    await loginAs(page, "kitchen", /\/dashboard\/kitchen$/);

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/dashboard/kitchen");
      await expect(page.getByText(/^Across \d+ kitchens?$/)).toBeVisible();
      await expectNoPageHorizontalOverflow(page);
    }
  });
});
