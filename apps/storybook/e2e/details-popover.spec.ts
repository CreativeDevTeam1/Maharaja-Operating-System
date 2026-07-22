import { expect, test } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

const storyId = "ui-detailspopover--default"

const scenarios = [
  {
    name: "LTR desktop",
    direction: "ltr",
    width: 1024,
    height: 768,
    trigger: "View message",
    dialog: "Dead-letter details",
    close: "Close details",
  },
  {
    name: "RTL mobile",
    direction: "rtl",
    width: 360,
    height: 800,
    trigger: "عرض الرسالة",
    dialog: "تفاصيل الرسالة المتعثرة",
    close: "إغلاق التفاصيل",
  },
] as const

for (const scenario of scenarios) {
  test(`details Popover interaction · ${scenario.name}`, async ({ page }) => {
    await page.setViewportSize({ width: scenario.width, height: scenario.height })
    await page.goto(
      `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(`theme:light;direction:${scenario.direction};contrast:normal;pointer:fine;motion:reduced`)}`,
      { waitUntil: "domcontentloaded" },
    )
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    const trigger = page.getByRole("button", { name: scenario.trigger })
    await expect(trigger).toBeVisible()

    await trigger.click()
    const dialog = page.getByRole("dialog", { name: scenario.dialog })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute("dir", scenario.direction)
    await expect(dialog.getByRole("button", { name: scenario.close })).toBeFocused()
    await expect(dialog.getByText(scenario.direction === "rtl" ? "اسم قائمة الانتظار" : "Queue name")).toBeVisible()
    await expect(dialog.getByText("Financial")).toBeVisible()

    const sharedCards = dialog.locator("[data-detail-card]")
    await expect(sharedCards).toHaveCount(6)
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
    await checkA11y(page, '[data-slot="popover-content"]', {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
    })

    if (test.info().project.name === "chromium") {
      await expect(dialog).toHaveScreenshot(`details-popover-${scenario.direction}.png`)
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

test("details Popover and Notification Drawer share the canonical detail-card treatment", async ({ page }) => {
  await page.goto(`/iframe.html?id=ui-detailspopover--long-content&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced`, {
    waitUntil: "domcontentloaded",
  })
  const popoverCard = page.getByRole("dialog", { name: "Dead-letter details" }).locator("[data-detail-card-item]").first()
  await expect(popoverCard).toBeVisible()
  const popoverStyle = await popoverCard.evaluate((card) => {
    const style = getComputedStyle(card)
    return {
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      borderRadius: style.borderRadius,
      boxShadow: style.boxShadow,
      padding: style.padding,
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
      padding: style.padding,
    }
  })

  expect(popoverStyle).toEqual(drawerStyle)
})

test("details Popover exposes loading, recoverable error, and keyboard-scroll states", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })

  await page.goto("/iframe.html?id=ui-detailspopover--loading&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const loadingDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  await expect(loadingDialog.getByRole("status")).toContainText("Loading message details")
  await expect(loadingDialog.getByRole("status")).toHaveAttribute("aria-busy", "true")

  await page.goto("/iframe.html?id=ui-detailspopover--error&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const errorDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  await expect(errorDialog.getByRole("alert")).toContainText("Details could not be loaded")
  await expect(errorDialog.getByRole("button", { name: "Try again" })).toBeVisible()

  await page.goto("/iframe.html?id=ui-detailspopover--empty&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const emptyDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  await expect(emptyDialog.getByRole("status")).toContainText("No record details")
  await expect(emptyDialog.getByRole("status")).toHaveAttribute("data-state", "empty")

  await page.goto("/iframe.html?id=ui-detailspopover--long-content&viewMode=story&globals=theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced", {
    waitUntil: "domcontentloaded",
  })
  const longDialog = page.getByRole("dialog", { name: "Dead-letter details" })
  const scrollRegion = longDialog.locator('[data-slot="details-popover-body"]')
  await expect(scrollRegion).toHaveAttribute("tabindex", "0")
  await expect.poll(() => scrollRegion.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
  await scrollRegion.focus()
  await page.keyboard.press("PageDown")
  await expect.poll(() => scrollRegion.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
})
