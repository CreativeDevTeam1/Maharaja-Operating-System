import { expect, test, type Page } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

function storyUrl(id: string, direction: "ltr" | "rtl") {
  const globals = `theme:light;direction:${direction};contrast:normal;pointer:fine;motion:reduced`
  return `/iframe.html?id=${id}&viewMode=story&globals=${encodeURIComponent(globals)}`
}

const details = {
  ltr: { open: "View details", title: "Dead-letter details", close: "Close details" },
  rtl: { open: "عرض التفاصيل", title: "تفاصيل الرسالة المتعثرة", close: "إغلاق التفاصيل" },
} as const

const workflow = {
  ltr: { open: "Create batch", title: "Create New Batch", close: "Close batch workflow" },
  rtl: { open: "إنشاء دفعة", title: "إنشاء دفعة جديدة", close: "إغلاق سير عمل الدفعة" },
} as const

/** The modal must sit centered in the viewport, in either direction. */
async function expectCentered(page: Page, dialog: ReturnType<Page["locator"]>) {
  const geometry = await dialog.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return {
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      left: rect.left,
      right: rect.right,
    }
  })
  expect(Math.abs(geometry.centerX - geometry.viewportWidth / 2)).toBeLessThanOrEqual(2)
  expect(Math.abs(geometry.centerY - geometry.viewportHeight / 2)).toBeLessThanOrEqual(2)
  expect(geometry.left).toBeGreaterThanOrEqual(-1)
  expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth + 1)
}

for (const direction of ["ltr", "rtl"] as const) {
  const t = details[direction]

  test(`record View details is a centered modal Dialog · ${direction}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.goto(storyUrl("ui-viewdetailsdialog--default", direction), {
      waitUntil: "domcontentloaded",
    })
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    const trigger = page.getByRole("button", { name: t.open })
    await expect(trigger).toHaveAttribute("data-view-details-trigger", "")

    // No anchored Popover surface is involved.
    await expect(page.locator('[data-slot="popover-content"]')).toHaveCount(0)

    await trigger.click()
    const dialog = page.getByRole("dialog", { name: t.title })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute("data-view-details-dialog", "")
    await expect(dialog).toHaveAttribute("data-slot", "dialog-content")
    await expectCentered(page, dialog)
    await expect(dialog).toHaveCSS("direction", direction)

    // A background-blocking overlay is present.
    await expect(page.locator('[data-slot="dialog-overlay"]')).toBeVisible()

    await injectAxe(page)
    await checkA11y(page, '[data-slot="dialog-content"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
    })

    // Focus is trapped: tabbing never escapes the modal.
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press("Tab")
      const inside = await dialog.evaluate((element) => element.contains(document.activeElement))
      expect(inside).toBe(true)
    }

    // Escape closes and focus returns to the trigger.
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()

    // The explicit close button also dismisses.
    await trigger.click()
    await page.getByRole("button", { name: t.close }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(trigger).toBeFocused()

    // An outside press dismisses too.
    await trigger.click()
    await expect(page.getByRole("dialog", { name: t.title })).toBeVisible()
    await page.mouse.click(6, 6)
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test(`workflow shell is a centered modal Dialog · ${direction}`, async ({ page }) => {
    const w = workflow[direction]
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(storyUrl("ui-workflowdialogcontent--default", direction), {
      waitUntil: "domcontentloaded",
    })
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    const trigger = page.getByRole("button", { name: w.open })
    await trigger.click()

    const dialog = page.getByRole("dialog", { name: w.title })
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('[data-slot="workflow-dialog-body"]')).toBeVisible()
    await expectCentered(page, dialog)
    await expect(dialog).toHaveCSS("direction", direction)

    await injectAxe(page)
    await checkA11y(page, '[data-slot="dialog-content"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
    })

    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
}

test("a guarded workflow cannot be dismissed while it is saving", async ({ page }) => {
  const w = workflow.ltr
  await page.goto(storyUrl("ui-workflowdialogcontent--close-disabled", "ltr"), {
    waitUntil: "domcontentloaded",
  })
  await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

  const dialog = page.getByRole("dialog", { name: w.title })
  await expect(dialog).toBeVisible()

  // Close button, Escape, and outside press are all blocked.
  await expect(page.getByRole("button", { name: w.close })).toBeDisabled()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeVisible()
  await page.mouse.click(6, 6)
  await expect(dialog).toBeVisible()
})

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`modals stay inside the viewport at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto(storyUrl("ui-viewdetailsdialog--default", "ltr"), {
      waitUntil: "domcontentloaded",
    })
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    await page.getByRole("button", { name: details.ltr.open }).click()
    const dialog = page.getByRole("dialog", { name: details.ltr.title })
    await expect(dialog).toBeVisible()

    const box = await dialog.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.x).toBeGreaterThanOrEqual(-1)
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1)
    expect(box!.height).toBeLessThanOrEqual(viewport.height)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })
}
