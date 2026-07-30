import { expect, test, type Page } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

const STORIES = {
  actions: "ui-table--fixed-action-column",
  children: "ui-table--row-actions-from-children",
} as const
type Composition = keyof typeof STORIES

function storyUrl(direction: "ltr" | "rtl", composition: Composition = "actions") {
  const globals = `theme:light;direction:${direction};contrast:normal;pointer:fine;motion:reduced`
  return `/iframe.html?id=${STORIES[composition]}&viewMode=story&globals=${encodeURIComponent(globals)}`
}

/** Opens the first row's collapsed action menu at a phone viewport. */
async function openRowMenu(page: Page, direction: "ltr" | "rtl" = "ltr", composition: Composition = "actions") {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(storyUrl(direction, composition), { waitUntil: "domcontentloaded" })

  const trigger = page.locator('tbody [data-slot="table-row-actions-trigger"]').first()
  await expect(trigger).toBeVisible()
  await trigger.click()

  const menu = page.locator('[data-slot="table-row-actions-menu"]')
  await expect(menu).toBeVisible()
  return { trigger, menu }
}

test("row actions collapse into a kebab with an enlarged touch target", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(storyUrl("ltr"), { waitUntil: "domcontentloaded" })

  // The individual icon buttons are replaced by one kebab per row.
  await expect(page.locator('tbody [data-slot="table-action-group"]')).toHaveCount(0)
  const trigger = page.locator('tbody [data-slot="table-row-actions-trigger"]').first()
  await expect(trigger).toBeVisible()

  const box = await trigger.boundingBox()
  expect(box!.width).toBeGreaterThanOrEqual(44)
  expect(box!.height).toBeGreaterThanOrEqual(44)
})

test("the menu lists every action vertically with an icon and a text label", async ({ page }) => {
  const { menu } = await openRowMenu(page)

  const items = menu.locator('[data-slot="table-row-action-item"], [data-row-action-item]')
  const count = await items.count()
  expect(count).toBeGreaterThan(1)

  const rows = await items.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect()
      const icon = element.querySelector("svg")
      const text = element.textContent?.trim() ?? ""
      return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        hasIcon: Boolean(icon),
        iconLeft: icon?.getBoundingClientRect().left ?? 0,
        text,
      }
    }),
  )

  for (const row of rows) {
    // Every entry carries both an icon and descriptive text.
    expect(row.hasIcon).toBe(true)
    expect(row.text.length).toBeGreaterThan(0)
    // Comfortable touch target.
    expect(row.height).toBeGreaterThanOrEqual(40)
  }

  // Single column: each entry starts at the same inline edge, stacked downward.
  const firstLeft = rows[0]!.left
  for (const row of rows) {
    expect(Math.abs(row.left - firstLeft)).toBeLessThanOrEqual(1)
    expect(Math.abs(row.width - rows[0]!.width)).toBeLessThanOrEqual(1)
  }
  for (let index = 1; index < rows.length; index += 1) {
    expect(rows[index]!.top).toBeGreaterThan(rows[index - 1]!.top)
  }

  // Icons align with one another, so labels line up too.
  const firstIconLeft = rows[0]!.iconLeft
  for (const row of rows) {
    expect(Math.abs(row.iconLeft - firstIconLeft)).toBeLessThanOrEqual(1)
  }
})

test("destructive actions keep their danger semantics in the menu", async ({ page }) => {
  const { menu } = await openRowMenu(page)

  const destructive = menu.locator('[data-variant="destructive"]')
  if ((await destructive.count()) === 0) test.skip(true, "story has no destructive row action")

  await expect(destructive.first()).toBeVisible()
  const color = await destructive.first().evaluate((element) => getComputedStyle(element).color)
  const neutral = await menu
    .locator('[data-slot="table-row-action-item"]:not([data-variant="destructive"])')
    .first()
    .evaluate((element) => getComputedStyle(element).color)
  expect(color).not.toBe(neutral)
})

test("the menu is keyboard operable and restores focus", async ({ page }) => {
  const { trigger, menu } = await openRowMenu(page)

  // Tab reaches the entries inside the menu.
  await page.keyboard.press("Tab")
  const focusedInside = await menu.evaluate((element) => element.contains(document.activeElement))
  expect(focusedInside).toBe(true)

  await page.keyboard.press("Escape")
  await expect(menu).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

for (const direction of ["ltr", "rtl"] as const) {
  test(`menu labels follow the reading direction · ${direction}`, async ({ page }) => {
    const { menu } = await openRowMenu(page, direction)

    await expect(menu).toHaveCSS("direction", direction)

    // The icon leads the label on the inline-start edge in both directions.
    const geometry = await menu
      .locator('[data-slot="table-row-action-item"], [data-row-action-item]')
      .first()
      .evaluate((element) => {
        const icon = element.querySelector("svg")!.getBoundingClientRect()
        const label = element.querySelector("span")!.getBoundingClientRect()
        return { iconStart: icon.left, labelStart: label.left, dir: getComputedStyle(element).direction }
      })

    if (direction === "ltr") {
      expect(geometry.iconStart).toBeLessThan(geometry.labelStart)
    } else {
      expect(geometry.iconStart).toBeGreaterThan(geometry.labelStart)
    }

    await injectAxe(page)
    await checkA11y(page, '[data-slot="table-row-actions-menu"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
    })
  })
}

test("the expanded action row returns above the breakpoint", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto(storyUrl("ltr"), { waitUntil: "domcontentloaded" })

  await expect(page.locator('tbody [data-slot="table-action-group"]').first()).toBeVisible()
  await expect(page.locator('tbody [data-slot="table-row-actions-trigger"]')).toHaveCount(0)
})

// Every Factory table composes raw children rather than the `actions` array,
// so that path must produce the same labelled vertical menu.
test("children-composed action cells produce the same labelled menu", async ({ page }) => {
  const { menu, trigger } = await openRowMenu(page, "ltr", "children")

  const items = menu.locator("[data-row-action-item]")
  await expect(items).toHaveCount(3)
  await expect(items.nth(0)).toHaveText("Edit")
  await expect(items.nth(1)).toHaveText("View details")
  await expect(items.nth(2)).toHaveText("Delete")

  // Destructive keeps its danger variant, and every entry has an icon.
  await expect(items.nth(2)).toHaveAttribute("data-variant", "destructive")
  for (let index = 0; index < 3; index += 1) {
    await expect(items.nth(index).locator("svg")).toHaveCount(1)
  }

  // Stacked in one column at a comfortable touch height.
  const rows = await items.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect()
      return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
    }),
  )
  for (const row of rows) {
    expect(Math.abs(row.left - rows[0]!.left)).toBeLessThanOrEqual(1)
    expect(Math.abs(row.width - rows[0]!.width)).toBeLessThanOrEqual(1)
    expect(row.height).toBeGreaterThanOrEqual(40)
  }
  expect(rows[1]!.top).toBeGreaterThan(rows[0]!.top)
  expect(rows[2]!.top).toBeGreaterThan(rows[1]!.top)

  await injectAxe(page)
  await checkA11y(page, '[data-slot="table-row-actions-menu"]', {
    axeOptions: {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    },
  })

  await page.keyboard.press("Escape")
  await expect(menu).toHaveCount(0)
  await expect(trigger).toBeFocused()
})
