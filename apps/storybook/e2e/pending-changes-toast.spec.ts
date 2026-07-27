import { expect, test } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

const storyId = "ui-apptoaster--aggregated-pending-changes"

const scenarios = [
  {
    name: "LTR mobile",
    direction: "ltr",
    width: 360,
    height: 800,
    add: "Add permission change",
    revert: "Revert permission change",
    one: "1 pending change",
    count: "2 pending changes",
    save: "Save changes",
    dismiss: "Dismiss",
    xPosition: "right",
  },
  {
    name: "RTL tablet",
    direction: "rtl",
    width: 768,
    height: 1024,
    add: "إضافة تغيير صلاحية",
    revert: "التراجع عن تغيير صلاحية",
    one: "تغيير واحد معلّق",
    count: "2 تغييرات معلّقة",
    save: "حفظ التغييرات",
    dismiss: "تجاهل",
    xPosition: "left",
  },
] as const

for (const scenario of scenarios) {
  test(`aggregated pending changes toast · ${scenario.name}`, async ({ page }) => {
    await page.setViewportSize({
      width: scenario.width,
      height: scenario.height,
    })
    await page.goto(
      `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(
        `theme:light;direction:${scenario.direction};contrast:normal;pointer:fine;motion:reduced`,
      )}`,
      { waitUntil: "domcontentloaded" },
    )

    const add = page.getByRole("button", { name: scenario.add })
    const revert = page.getByRole("button", { name: scenario.revert })
    await expect(add).toBeVisible()
    await add.click()
    const toast = page.getByTestId("storybook-pending-changes")
    await expect(toast).toContainText(scenario.one)
    await expect(add).toBeFocused()
    await toast.evaluate((element) => {
      element.dataset.pendingToastInstance = "stable"
    })

    await add.click()
    await expect(toast).toHaveCount(1)
    await expect(toast).toContainText(scenario.count)
    await expect(toast).toHaveAttribute("data-pending-toast-instance", "stable")
    await revert.click()
    await expect(toast).toContainText(scenario.one)
    await toast.getByRole("button", { name: scenario.dismiss }).click()
    await expect(toast).toHaveCount(0)
    await expect(page.getByTestId("pending-count")).toHaveText("0")

    await add.click()
    await toast.getByRole("button", { name: scenario.save }).click()
    await expect(toast).toHaveCount(0)
    await expect(page.getByTestId("pending-count")).toHaveText("0")

    await add.click()
    await add.click()
    await expect(toast).toContainText(scenario.count)
    await expect(toast).toHaveAttribute("data-x-position", scenario.xPosition)
    await expect(toast).toHaveCSS("direction", scenario.direction)
    await expect(toast.getByRole("button", { name: scenario.save })).toBeEnabled()
    await expect(toast.getByRole("button", { name: scenario.dismiss })).toBeEnabled()
    await expect(toast.locator("[data-close-button]")).toHaveCount(0)
    await expect(
      toast.locator("xpath=ancestor::section[@aria-live='polite']"),
    ).toHaveCount(1)
    await expect(
      page.locator(".maharaja-notification-alert-toaster [data-sonner-toast]"),
    ).toHaveCount(1)

    const bounds = await toast.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(scenario.width)
    expect(bounds!.y).toBeGreaterThanOrEqual(0)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(scenario.height)

    await injectAxe(page)
    await checkA11y(page, '[data-testid="storybook-pending-changes"]', {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
    })

    if (test.info().project.name === "chromium") {
      await expect(toast).toHaveScreenshot(
        `pending-changes-toast-${scenario.direction}.png`,
      )
    }
  })
}
