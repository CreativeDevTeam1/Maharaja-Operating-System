import { expect, test } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

function storyUrl(id: string, direction: "ltr" | "rtl") {
  const globals = `theme:light;direction:${direction};contrast:normal;pointer:fine;motion:reduced`
  return `/iframe.html?id=${id}&viewMode=story&globals=${encodeURIComponent(globals)}`
}

const copy = {
  ltr: {
    label: "More filters",
    apply: "Apply filters",
    reset: "Reset filters",
    document: "Document",
    range: "Value range",
    min: "Min value",
  },
  rtl: {
    label: "عوامل تصفية إضافية",
    apply: "تطبيق عوامل التصفية",
    reset: "إعادة تعيين",
    document: "المستند",
    range: "نطاق القيمة",
    min: "أقل قيمة",
  },
} as const

for (const direction of ["ltr", "rtl"] as const) {
  const t = copy[direction]

  test(`mega filter opens downward with grouped sections · ${direction}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.goto(storyUrl("ui-megafilter--default", direction), { waitUntil: "domcontentloaded" })
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    // The Default play function leaves the control closed and unfiltered.
    const trigger = page.locator('[data-slot="mega-filter-trigger"]')
    await expect(trigger).toBeVisible()

    await trigger.click()
    const panel = page.locator('[data-slot="mega-filter-content"]')
    await expect(panel).toBeVisible()

    // Opens below the trigger, never above it.
    await expect(panel).toHaveAttribute("data-side", "bottom")
    const [triggerBox, panelBox] = await Promise.all([trigger.boundingBox(), panel.boundingBox()])
    expect(panelBox!.y).toBeGreaterThanOrEqual(triggerBox!.y + triggerBox!.height - 1)

    // Filters are presented in labelled groups.
    await expect(panel.getByRole("heading", { name: t.document })).toBeVisible()
    await expect(panel.getByRole("heading", { name: t.range })).toBeVisible()
    await expect(panel.getByRole("group", { name: t.label })).toBeVisible()

    // Apply and Reset are both offered.
    await expect(panel.getByRole("button", { name: t.apply })).toBeVisible()
    await expect(panel.getByRole("button", { name: t.reset })).toBeVisible()

    await expect(panel).toHaveCSS("direction", direction)
    expect(panelBox!.x).toBeGreaterThanOrEqual(-1)
    expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(1024 + 1)

    await injectAxe(page)
    await checkA11y(page, '[data-slot="mega-filter-content"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
    })

    await page.keyboard.press("Escape")
    await expect(panel).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
}

test("staged values only take effect on Apply, and Reset clears them", async ({ page }) => {
  const t = copy.ltr
  await page.goto(storyUrl("ui-megafilter--default", "ltr"), { waitUntil: "domcontentloaded" })
  await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

  const trigger = page.locator('[data-slot="mega-filter-trigger"]')
  const summary = page.getByTestId("applied-summary")

  await trigger.click()
  const panel = page.locator('[data-slot="mega-filter-content"]')
  await panel.getByLabel(t.min).fill("900")

  // Staged only — nothing is committed until Apply.
  await expect(summary).toHaveText("all · all · — · —")

  await panel.getByRole("button", { name: t.apply }).click()
  await expect(panel).toHaveCount(0)
  await expect(summary).toContainText("900")

  // Reset clears the staged values and keeps the panel open to show it.
  await trigger.click()
  await panel.getByRole("button", { name: t.reset }).click()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel(t.min)).toHaveValue("")

  await panel.getByRole("button", { name: t.apply }).click()
  await expect(summary).toContainText("all · all · — · —")
  await expect(trigger.locator('[data-slot="mega-filter-count"]')).toHaveCount(0)
})

test("the trigger advertises how many advanced filters are applied", async ({ page }) => {
  await page.goto(storyUrl("ui-megafilter--default", "ltr"), { waitUntil: "domcontentloaded" })
  await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

  const trigger = page.locator('[data-slot="mega-filter-trigger"]')
  await expect(trigger.locator('[data-slot="mega-filter-count"]')).toHaveCount(0)

  await trigger.click()
  const panel = page.locator('[data-slot="mega-filter-content"]')
  await panel.getByLabel(copy.ltr.min).fill("250")
  await panel.getByRole("button", { name: copy.ltr.apply }).click()

  await expect(trigger).toHaveAttribute("data-active-count", "1")
  await expect(trigger.locator('[data-slot="mega-filter-count"]')).toHaveText("1")
})

test("a disabled mega filter cannot be opened", async ({ page }) => {
  await page.goto(storyUrl("ui-megafilter--disabled", "ltr"), { waitUntil: "domcontentloaded" })

  const trigger = page.locator('[data-slot="mega-filter-trigger"]')
  await expect(trigger).toBeDisabled()
  await trigger.click({ force: true })
  await expect(page.locator('[data-slot="mega-filter-content"]')).toHaveCount(0)
})

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`mega filter stays inside the viewport at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto(storyUrl("ui-megafilter--default", "ltr"), { waitUntil: "domcontentloaded" })
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    await page.locator('[data-slot="mega-filter-trigger"]').click()
    const panel = page.locator('[data-slot="mega-filter-content"]')
    await expect(panel).toBeVisible()

    const box = await panel.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(-1)
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1)
    expect(box!.height).toBeLessThanOrEqual(viewport.height)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })
}
