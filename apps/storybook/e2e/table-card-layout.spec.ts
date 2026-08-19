import { expect, test, type Locator, type Page } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

type Geometry = {
  cardHeight: number
  tableHeight: number
  tableTop: number
  headerTop: number
  paginationTop: number
}

const storyId = "ui-table--fixed-card"

async function openFixture(
  page: Page,
  options: { width?: number; height?: number; direction?: "ltr" | "rtl" } = {},
) {
  const width = options.width ?? 1024
  const height = options.height ?? 900
  const direction = options.direction ?? "ltr"
  const globals = `theme:light;direction:${direction};contrast:normal;pointer:coarse;motion:reduced`

  await page.setViewportSize({ width, height })
  await page.goto(
    `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(globals)}`,
    { waitUntil: "domcontentloaded" },
  )
  await expect(page.getByTestId("fixed-table-card")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

async function geometry(page: Page): Promise<Geometry> {
  return page.evaluate(() => {
    const card = document.querySelector<HTMLElement>("[data-testid='fixed-table-card']")!
    const table = card.querySelector<HTMLElement>("[data-slot='table-container']")!
    const header = card.querySelector<HTMLElement>("[data-slot='table-header']")!
    const pagination = card.querySelector<HTMLElement>("[data-slot='data-table-pagination']")!
    const cardRect = card.getBoundingClientRect()
    const tableRect = table.getBoundingClientRect()
    const headerRect = header.getBoundingClientRect()
    const paginationRect = pagination.getBoundingClientRect()

    return {
      cardHeight: cardRect.height,
      tableHeight: tableRect.height,
      tableTop: tableRect.top,
      headerTop: headerRect.top,
      paginationTop: paginationRect.top,
    }
  })
}

function expectStable(actual: Geometry, expected: Geometry) {
  expect(actual.cardHeight).toBeCloseTo(expected.cardHeight, 0)
  expect(actual.tableHeight).toBeCloseTo(expected.tableHeight, 0)
  expect(actual.tableTop).toBeCloseTo(expected.tableTop, 0)
  expect(actual.headerTop).toBeCloseTo(expected.headerTop, 0)
  expect(actual.paginationTop).toBeCloseTo(expected.paginationTop, 0)
}

async function expectTouchTargets(locator: Locator) {
  const boxes = await locator.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    }),
  )
  for (const box of boxes) {
    expect.soft(box.width).toBeGreaterThanOrEqual(44)
    expect.soft(box.height).toBeGreaterThanOrEqual(44)
  }
}

test.describe("fixed data-table card contract", () => {
  test("pagination, last page, page size, filtering, sorting, selection, and async states preserve geometry", async ({ page }) => {
    await openFixture(page)
    const initial = await geometry(page)
    expect(initial.tableHeight).toBe(512)

    const nextPage = page.getByRole("button", { name: "Go to next page" })
    await nextPage.click()
    expectStable(await geometry(page), initial)
    await nextPage.click()
    await expect(page.getByText("PO-0023", { exact: true })).toBeVisible()
    expectStable(await geometry(page), initial)

    await page.getByRole("combobox", { name: "Rows per page" }).click()
    await page.getByRole("option", { name: "25", exact: true }).click()
    await expect(page.getByText("Showing 1–23 of 23", { exact: true })).toBeVisible()
    expectStable(await geometry(page), initial)

    const search = page.getByRole("textbox", { name: "Search purchase orders" })
    await search.fill("no matching purchase order")
    await expect(page.getByText("No purchase orders match the current filters.")).toBeVisible()
    expectStable(await geometry(page), initial)
    await search.fill("")

    const sort = page.getByRole("button", { name: "Sort by reference" })
    await sort.click()
    await expect(sort).toBeFocused()
    expectStable(await geometry(page), initial)

    const firstSelection = page.getByRole("checkbox").first()
    await firstSelection.check()
    await expect(firstSelection).toBeChecked()
    expectStable(await geometry(page), initial)

    const state = page.getByRole("combobox", { name: "Table state" })
    for (const label of ["Loading", "Empty", "Error", "Ready"]) {
      await state.click()
      await page.getByRole("option", { name: label, exact: true }).click()
      expectStable(await geometry(page), initial)
    }
  })

  test("keyboard, semantic table, WCAG AA, touch targets, and reduced motion remain intact", async ({ page }) => {
    await openFixture(page, { width: 768, height: 1024 })
    const viewport = page.getByRole("region", { name: "Purchase orders data table" })
    await viewport.focus()
    await expect(viewport).toBeFocused()
    await page.keyboard.press("ArrowDown")

    const card = page.getByTestId("fixed-table-card")
    await expect(card.locator("table")).toHaveCount(1)
    await expect(card.locator("thead th")).toHaveCount(5)
    await expect(card.locator("tbody tr")).toHaveCount(10)
    await expect(card.locator("th[aria-sort]")).toHaveAttribute("aria-sort", "ascending")
    // Scoped to the page-navigation buttons, which is the exact element set
    // this assertion has always covered. The rows-per-page control sits in the
    // same footer but is a `sm` control, which globals.css deliberately exempts
    // from the 44px coarse-pointer rule along with the other dense variants.
    await expectTouchTargets(
      card.locator("[data-slot='data-table-pagination'] [data-slot='pagination'] button"),
    )

    const transitionDuration = await page.locator("tbody tr").first().evaluate(
      (row) => getComputedStyle(row).transitionDuration,
    )
    expect(Number.parseFloat(transitionDuration)).toBeLessThanOrEqual(0.01)

    await injectAxe(page)
    await checkA11y(page, "#storybook-root", {
      detailedReport: true,
      detailedReportOptions: { html: true },
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
        rules: {
          region: { enabled: false },
        },
      },
    })
  })

  for (const viewport of [
    { width: 360, height: 800, direction: "ltr" as const },
    { width: 768, height: 1024, direction: "rtl" as const },
    { width: 1024, height: 768, direction: "ltr" as const },
    { width: 1440, height: 900, direction: "rtl" as const },
  ]) {
    test(`responsive visual contract at ${viewport.width}px ${viewport.direction}`, async ({ page }) => {
      await openFixture(page, viewport)
      await expect(page.locator("html")).toHaveAttribute("dir", viewport.direction)
      const current = await geometry(page)
      expect(current.tableHeight).toBe(512)
      expect(current.paginationTop).toBeCloseTo(current.tableTop + current.tableHeight, 0)

      const horizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(horizontalOverflow).toBeLessThanOrEqual(1)
      await expect(page.getByTestId("fixed-table-card")).toHaveScreenshot(
        `table-card-${viewport.direction}-${viewport.width}.png`,
      )
    })
  }
})
