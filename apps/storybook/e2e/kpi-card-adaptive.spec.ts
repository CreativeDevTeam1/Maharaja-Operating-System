import { expect, test, type Page } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

type CardRect = {
  left: number
  right: number
  top: number
  width: number
}

type GridGeometry = {
  cardCount: string | null
  display: string
  flexWrap: string
  gap: number
  width: number
  cards: CardRect[]
}

const storyGlobals = (direction: "ltr" | "rtl") =>
  `theme:light;direction:${direction};contrast:normal;pointer:fine;motion:reduced`

async function openStory(
  page: Page,
  storyId: string,
  viewport: { width: number; height: number },
  direction: "ltr" | "rtl" = "ltr",
) {
  await page.setViewportSize(viewport)
  await page.goto(
    `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(storyGlobals(direction))}`,
    { waitUntil: "domcontentloaded" },
  )
  await expect(page.locator("#storybook-root")).toBeVisible()
  await expect.poll(async () =>
    page.evaluate(() => document.fonts.status).catch(() => "loading"),
  ).toBe("loaded")
  await expect(page.locator("#storybook-root")).toBeVisible()
}

async function geometry(page: Page, count: number): Promise<GridGeometry> {
  return page.getByTestId(`kpi-grid-${count}`).evaluate((grid) => {
    const gridRect = grid.getBoundingClientRect()
    const styles = getComputedStyle(grid)
    const cards = Array.from(grid.querySelectorAll<HTMLElement>(':scope > [data-slot="kpi-card"]'))
      .map((card) => {
        const rect = card.getBoundingClientRect()
        return {
          left: rect.left,
          right: rect.right,
          top: rect.top,
          width: rect.width,
        }
      })

    return {
      cardCount: grid.getAttribute("data-card-count"),
      display: styles.display,
      flexWrap: styles.flexWrap,
      gap: Number.parseFloat(styles.columnGap),
      width: gridRect.width,
      cards,
    }
  })
}

function rowCounts(cards: CardRect[]) {
  return cards.reduce<number[]>((rows, card) => {
    const rowIndex = cards
      .filter((candidate) => candidate.top < card.top - 2)
      .map((candidate) => candidate.top)
      .filter((top, index, tops) => tops.findIndex((value) => Math.abs(value - top) <= 2) === index)
      .length
    rows[rowIndex] = (rows[rowIndex] ?? 0) + 1
    return rows
  }, [])
}

function expectEqualWidths(layout: GridGeometry) {
  const widths = layout.cards.map((card) => card.width)
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(2)
}

function expectFilledRows(layout: GridGeometry) {
  const tops = Array.from(new Set(layout.cards.map((card) => Math.round(card.top))))
  for (const top of tops) {
    const row = layout.cards.filter((card) => Math.abs(card.top - top) <= 2)
    const occupiedWidth = row.reduce((sum, card) => sum + card.width, 0) + layout.gap * (row.length - 1)
    expect(Math.abs(occupiedWidth - layout.width)).toBeLessThanOrEqual(2)
  }
}

test("KpiCardGrid adapts one to four cards across mobile, tablet, and desktop", async ({ page }, testInfo) => {
  await openStory(page, "ui-kpicard--adaptive-layout", { width: 1280, height: 1600 })

  for (const count of [1, 2, 3, 4]) {
    const layout = await geometry(page, count)
    expect(layout.display).toBe("flex")
    expect(layout.flexWrap).toBe("wrap")
    expect(layout.cardCount).toBe(String(count))
    expect(layout.gap).toBe(16)
    expect(rowCounts(layout.cards)).toEqual([count])
    expectEqualWidths(layout)
    expectFilledRows(layout)
  }

  await openStory(page, "ui-kpicard--adaptive-layout", { width: 768, height: 2200 })
  for (const count of [1, 2, 3]) {
    const layout = await geometry(page, count)
    expect(rowCounts(layout.cards)).toEqual([count])
    expectEqualWidths(layout)
    expectFilledRows(layout)
  }
  const tabletFour = await geometry(page, 4)
  expect(rowCounts(tabletFour.cards)).toEqual([2, 2])
  expectEqualWidths(tabletFour)
  expectFilledRows(tabletFour)
  await testInfo.attach("kpi-adaptive-tablet-ltr", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  })

  await openStory(page, "ui-kpicard--adaptive-layout", { width: 360, height: 3600 })
  for (const count of [1, 2, 3, 4]) {
    const layout = await geometry(page, count)
    expect(layout.gap).toBe(12)
    expect(rowCounts(layout.cards)).toEqual(Array.from({ length: count }, () => 1))
    expectEqualWidths(layout)
    expectFilledRows(layout)
  }
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(1)
})

test("KpiCardGrid preserves RTL geometry, focus order, hover, and semantics", async ({ page }, testInfo) => {
  await openStory(page, "ui-kpicard--adaptive-layout", { width: 768, height: 2200 }, "rtl")

  const rtlFour = await geometry(page, 4)
  expect(rowCounts(rtlFour.cards)).toEqual([2, 2])
  expectEqualWidths(rtlFour)
  expectFilledRows(rtlFour)
  await expect(page.getByTestId("kpi-grid-4")).toHaveCSS("direction", "rtl")

  const firstLink = page.locator('[data-slot="kpi-card-action"] a').first()
  const firstCard = firstLink.locator('xpath=ancestor::*[@data-slot="kpi-card"]')
  await firstLink.hover()
  await expect.poll(() => firstCard.evaluate((card) => getComputedStyle(card).boxShadow))
    .not.toBe("none")

  await page.mouse.move(0, 0)
  const expectedFocusOrder = [
    "#metric-1-1",
    "#metric-2-1",
    "#metric-2-2",
    "#metric-3-1",
    "#metric-3-2",
    "#metric-3-3",
    "#metric-4-1",
    "#metric-4-2",
    "#metric-4-3",
    "#metric-4-4",
  ]
  const actualFocusOrder: string[] = []
  for (const expectedHref of expectedFocusOrder) {
    await page.keyboard.press("Tab")
    const href = await page.locator(":focus").getAttribute("href")
    actualFocusOrder.push(href ?? "")
    expect(href).toBe(expectedHref)
  }
  expect(actualFocusOrder).toEqual(expectedFocusOrder)

  await expect(page.getByRole("group", { name: /Metric|المؤشر/ })).toHaveCount(10)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(1)

  await injectAxe(page)
  await checkA11y(page, undefined, {
    axeOptions: {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    },
    includedImpacts: ["serious", "critical"],
  })

  await testInfo.attach("kpi-adaptive-tablet-rtl", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  })
})

test("KpiCardGrid keeps loading, empty, and error card states aligned", async ({ page }) => {
  await openStory(page, "ui-kpicard--operational-states", { width: 1280, height: 800 })

  const grid = page.locator('[data-slot="kpi-card-grid"]')
  await expect(grid).toHaveAttribute("data-layout", "adaptive-flex")
  await expect(grid).toHaveAttribute("data-card-count", "3")
  await expect(grid.locator(':scope > [data-slot="kpi-card"]')).toHaveCount(3)
  await expect(grid.locator('[data-state="loading"]')).toHaveAttribute("aria-busy", "true")
  await expect(grid.locator('[data-state="empty"]')).toHaveAttribute("role", "group")
  await expect(grid.locator('[data-state="error"]')).toHaveAttribute("role", "alert")

  const stateWidths = await grid.locator(':scope > [data-slot="kpi-card"]').evaluateAll((cards) =>
    cards.map((card) => card.getBoundingClientRect().width),
  )
  expect(Math.max(...stateWidths) - Math.min(...stateWidths)).toBeLessThanOrEqual(2)

  await injectAxe(page)
  await checkA11y(page, undefined, {
    includedImpacts: ["serious", "critical"],
  })
})
