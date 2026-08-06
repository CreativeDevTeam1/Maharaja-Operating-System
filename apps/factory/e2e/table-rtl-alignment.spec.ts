import { expect, test, type Browser, type Page } from "@playwright/test";

const password = process.env.FACTORY_E2E_PASSWORD ?? "";
const baseURL = process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000";

type CellProbe = {
  align: string;
  dir: string;
  visual: "left" | "right" | "center";
  hasBdi: boolean;
};

type ColumnProbe = { head: CellProbe; cell: CellProbe };

/** Fresh context per language so each run gets a clean session and SSR dir. */
async function openAsInventory(browser: Browser, language: "en" | "ar"): Promise<Page> {
  const context = await browser.newContext();
  await context.addCookies([{ name: "maharaja-language", value: language, url: baseURL }]);
  const page = await context.newPage();
  await page.goto("/login");
  await page.locator("#email:visible").fill("inventory");
  await page.locator("#password:visible").fill(password);
  await page.locator('button[type="submit"]:visible').click();
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
  await expect(page.locator("html")).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
  return page;
}

/** Computed alignment of a header/first-body-cell pair for one column. */
async function probeColumn(page: Page, tableIndex: number, columnIndex: number): Promise<ColumnProbe> {
  await page.waitForSelector("table tbody tr td");
  return page.evaluate(
    ([tIdx, cIdx]) => {
      const resolveVisual = (align: string, dir: string) => {
        if (align === "center") return "center" as const;
        if (align === "left") return "left" as const;
        if (align === "right") return "right" as const;
        if (align === "end") return dir === "rtl" ? ("left" as const) : ("right" as const);
        return dir === "rtl" ? ("right" as const) : ("left" as const);
      };
      const probe = (el: Element) => {
        const cs = getComputedStyle(el);
        return {
          align: cs.textAlign,
          dir: cs.direction,
          visual: resolveVisual(cs.textAlign, cs.direction),
          hasBdi: el.querySelector("bdi") !== null,
        };
      };
      const table = document.querySelectorAll("table")[tIdx]!;
      const head = table.querySelectorAll("thead th")[cIdx]!;
      const cell = table.querySelector("tbody tr:not([data-slot='table-state-row'])")!.querySelectorAll("td")[cIdx]!;
      return { head: probe(head), cell: probe(cell) };
    },
    [tableIndex, columnIndex] as const,
  );
}

test.describe("Table alignment adapts between LTR and RTL", () => {
  test.skip(!password, "Set FACTORY_E2E_PASSWORD for the inventory account.");

  test("text columns start-align in LTR and mirror to the right in RTL, headers matching cells", async ({ browser }) => {
    const en = await openAsInventory(browser, "en");
    await en.goto("/dashboard/suppliers");
    // Column 1 = supplier name (plain text).
    const enCol = await probeColumn(en, 0, 1);
    expect(enCol.head.visual).toBe("left");
    expect(enCol.cell.visual).toBe("left");
    await en.context().close();

    const ar = await openAsInventory(browser, "ar");
    await ar.goto("/dashboard/suppliers");
    const arCol = await probeColumn(ar, 0, 1);
    expect(arCol.head.visual).toBe("right");
    expect(arCol.cell.visual).toBe("right");
    await ar.context().close();
  });

  test("font-mono cells keep the document direction on the cell, isolate content in a <bdi>, and match their header", async ({ browser }) => {
    const ar = await openAsInventory(browser, "ar");
    await ar.goto("/dashboard/suppliers");
    // Column 3 = phone number (font-mono on the TableCell).
    const arCol = await probeColumn(ar, 0, 3);
    // The td itself must not be direction-hijacked to LTR in an RTL document.
    expect(arCol.cell.dir).toBe("rtl");
    expect(arCol.cell.hasBdi).toBe(true);
    expect(arCol.cell.visual).toBe(arCol.head.visual);
    expect(arCol.cell.visual).toBe("right");
    await ar.context().close();
  });

  test("deliberately end-aligned numeric columns mirror with their headers", async ({ browser }) => {
    // Current-stock table: Quantity column is text-end + font-mono.
    const en = await openAsInventory(browser, "en");
    await en.goto("/dashboard/inventory");
    const enCol = await probeColumn(en, 0, 3);
    expect(enCol.head.visual).toBe("right");
    expect(enCol.cell.visual).toBe("right");
    await en.context().close();

    const ar = await openAsInventory(browser, "ar");
    await ar.goto("/dashboard/inventory");
    const arCol = await probeColumn(ar, 0, 3);
    expect(arCol.head.visual).toBe("left");
    expect(arCol.cell.visual).toBe("left");
    await ar.context().close();
  });

  test("centered status columns stay centered in both directions", async ({ browser }) => {
    for (const language of ["en", "ar"] as const) {
      const page = await openAsInventory(browser, language);
      await page.goto("/dashboard/suppliers");
      // Column 5 = status badge (text-center, fixed width).
      const col = await probeColumn(page, 0, 5);
      expect(col.head.visual).toBe("center");
      expect(col.cell.visual).toBe("center");
      await page.context().close();
    }
  });

  test("sticky action column pins to the inline-end edge in both directions", async ({ browser }) => {
    for (const language of ["en", "ar"] as const) {
      const page = await openAsInventory(browser, language);
      await page.goto("/dashboard/suppliers");
      await page.waitForSelector("table tbody tr td");
      const probe = await page.evaluate(() => {
        const container = document.querySelector("[data-slot='table-container']")!;
        const cell = container.querySelector("tbody td[class*='sticky']")!;
        const cs = getComputedStyle(cell);
        const containerRect = container.getBoundingClientRect();
        const cellRect = cell.getBoundingClientRect();
        return {
          position: cs.position,
          distanceToLeft: Math.abs(cellRect.left - containerRect.left),
          distanceToRight: Math.abs(containerRect.right - cellRect.right),
        };
      });
      expect(probe.position).toBe("sticky");
      // Inline-end = right edge in LTR, left edge in RTL.
      if (language === "en") {
        expect(probe.distanceToRight).toBeLessThan(probe.distanceToLeft);
      } else {
        expect(probe.distanceToLeft).toBeLessThan(probe.distanceToRight);
      }
      await page.context().close();
    }
  });
});
