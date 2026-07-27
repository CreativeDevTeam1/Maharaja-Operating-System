import { expect, test } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

const storyId = "ui-viewdetailsdialog--default"

const scenarios = [
  {
    name: "LTR desktop",
    direction: "ltr",
    width: 1024,
    height: 768,
    trigger: "View details",
    dialog: "Dead-letter details",
    close: "Close details",
  },
  {
    name: "RTL mobile",
    direction: "rtl",
    width: 360,
    height: 800,
    trigger: "عرض التفاصيل",
    dialog: "تفاصيل الرسالة المتعثرة",
    close: "إغلاق التفاصيل",
  },
] as const

for (const scenario of scenarios) {
  test(`record View details interaction · ${scenario.name}`, async ({ page }) => {
    await page.setViewportSize({ width: scenario.width, height: scenario.height })
    await page.goto(
      `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(`theme:light;direction:${scenario.direction};contrast:normal;pointer:fine;motion:reduced`)}`,
      { waitUntil: "domcontentloaded" },
    )
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    const trigger = page.getByRole("button", { name: scenario.trigger })
    await expect(trigger).toBeVisible()
    await expect(trigger).toHaveAttribute("data-view-details-trigger", "")

    await trigger.click()
    const dialog = page.getByRole("dialog", { name: scenario.dialog })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute("data-view-details-dialog", "")
    await expect(dialog).toHaveAttribute("data-slot", "dialog-content")

    // Modality: everything behind the modal is hidden from assistive tech.
    // Radix expresses this by marking background siblings aria-hidden rather
    // than by setting aria-modal on the content.
    const backgroundHidden = await dialog.evaluate((element) => {
      const layer = element.closest("body > *")
      return [...document.body.children]
        .filter((child) => child !== layer && child.tagName !== "SCRIPT")
        .every((child) => child.getAttribute("aria-hidden") === "true")
    })
    expect(backgroundHidden).toBe(true)

    await expect(dialog).toHaveCSS("direction", scenario.direction)
    await expect(dialog.getByRole("button", { name: scenario.close })).toBeFocused()
    await expect(dialog.getByText(scenario.direction === "rtl" ? "اسم قائمة الانتظار" : "Queue name")).toBeVisible()
    await expect(dialog.getByText("Financial")).toBeVisible()

    // 3 grid items + 2 items inside the payload section.
    const sharedCards = dialog.locator("[data-detail-card]")
    await expect(sharedCards).toHaveCount(5)
    const cardStyles = await sharedCards.evaluateAll((cards) => cards.map((card) => {
      const style = getComputedStyle(card)
      return {
        backgroundColor: style.backgroundColor,
        borderRadius: style.borderRadius,
        boxShadow: style.boxShadow,
      }
    }))
    expect(cardStyles.every((style) => style.backgroundColor !== "rgb(0, 0, 0)")).toBe(true)
    expect(new Set(cardStyles.map((style) => style.borderRadius)).size).toBe(1)

    const bounds = await dialog.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(scenario.width)
    expect(bounds!.y).toBeGreaterThanOrEqual(0)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(scenario.height)

    await injectAxe(page)
    await checkA11y(page, '[data-slot="dialog-content"]', {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
    })

    if (test.info().project.name === "chromium") {
      await expect(dialog).toHaveScreenshot(`details-dialog-${scenario.direction}.png`)
    }

    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.click()
    await page.mouse.click(4, 4)
    await expect(dialog).toBeHidden()

    await trigger.click()
    await dialog.getByRole("button", { name: scenario.close }).click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })
}

test("record View Dialog and Notification Drawer share the canonical detail-card treatment", async ({ page }) => {
  await page.goto(`/iframe.html?id=ui-viewdetailsdialog--long-content&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced`, {
    waitUntil: "domcontentloaded",
  })
  const dialogCard = page.getByRole("dialog", { name: "Dead-letter details" }).locator("[data-detail-card-item]").first()
  await expect(dialogCard).toBeVisible()
  const dialogStyle = await dialogCard.evaluate((card) => {
    const style = getComputedStyle(card)
    return {
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      borderRadius: style.borderRadius,
      boxShadow: style.boxShadow,
      // Padding is intentionally excluded: the drawer variant reserves an
      // inline-start icon slot, so it legitimately differs from the grid
      // variant. What must match is the shared surface treatment below.
      paddingBlock: style.paddingBlock,
    }
  })

  await page.goto("/iframe.html?id=ui-notificationdrawer--default&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const drawerCard = page.getByRole("dialog").locator("[data-detail-card-item]").first()
  await expect(drawerCard).toBeVisible()
  const drawerStyle = await drawerCard.evaluate((card) => {
    const style = getComputedStyle(card)
    return {
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      borderRadius: style.borderRadius,
      boxShadow: style.boxShadow,
      // Padding is intentionally excluded: the drawer variant reserves an
      // inline-start icon slot, so it legitimately differs from the grid
      // variant. What must match is the shared surface treatment below.
      paddingBlock: style.paddingBlock,
    }
  })

  expect(dialogStyle).toEqual(drawerStyle)
})

test("record View Dialog exposes loading, recoverable error, and keyboard-scroll states", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })

  await page.goto("/iframe.html?id=ui-viewdetailsdialog--loading&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const loadingDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  await expect(loadingDialog.getByRole("status")).toContainText("Loading message details")
  await expect(loadingDialog.getByRole("status")).toHaveAttribute("aria-busy", "true")

  await page.goto("/iframe.html?id=ui-viewdetailsdialog--error-state&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const errorDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  await expect(errorDialog.getByRole("alert")).toContainText("Details could not be loaded")
  await expect(errorDialog.getByRole("button", { name: "Try again" })).toBeVisible()

  await page.goto("/iframe.html?id=ui-viewdetailsdialog--empty&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const emptyDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  await expect(emptyDialog.getByRole("status")).toContainText("No record details")
  await expect(emptyDialog.getByRole("status")).toHaveAttribute("data-state", "empty")

  await page.goto("/iframe.html?id=ui-viewdetailsdialog--long-content&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const longDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  const scrollRegion = longDialog.locator('[data-slot="details-dialog-body"]')
  await expect(scrollRegion).toHaveAttribute("tabindex", "0")
  await expect.poll(() => scrollRegion.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
  await scrollRegion.focus()
  await page.keyboard.press("PageDown")
  await expect.poll(() => scrollRegion.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
})

test("table View icon actions use the canonical Dialog composition", async ({ page }) => {
  await page.goto(
    "/iframe.html?id=ui-table--fixed-action-column&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced",
    { waitUntil: "domcontentloaded" },
  )

  const view = page.getByRole("button", { name: "View", exact: true }).first()
  await expect(view).toHaveAttribute("data-view-details-trigger", "")
  await view.click()

  const details = page.getByRole("dialog", { name: "Request details" })
  await expect(details).toBeVisible()
  await expect(details).toHaveAttribute("data-view-details-dialog", "")
  await expect(details).toContainText("REQ-001")
  await expect(details).toContainText("Pending")

  await page.keyboard.press("Escape")
  await expect(details).toBeHidden()
  await expect(view).toBeFocused()
})
