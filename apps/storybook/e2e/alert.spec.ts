import { expect, test } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

const fullMotionGlobals =
  "theme:light;direction:ltr;contrast:normal;pointer:fine;motion:full"
const reducedRtlGlobals =
  "theme:dark;direction:rtl;contrast:normal;pointer:coarse;motion:reduced"

function storyUrl(id: string, globals = fullMotionGlobals) {
  return `/iframe.html?id=${id}&viewMode=story&globals=${encodeURIComponent(globals)}`
}

test.describe("Alert component contract", () => {
  test("renders every semantic variant with AA accessibility and visual stability", async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on("pageerror", (error) => pageErrors.push(error.message))
    await page.setViewportSize({ width: 360, height: 900 })
    await page.goto(storyUrl("ui-alert--all-variants"), {
      waitUntil: "networkidle",
    })

    const root = page.locator("#storybook-root")
    const alerts = root.locator("[data-slot='alert']")
    await expect(root).toBeVisible()
    await expect(alerts).toHaveCount(7)
    expect(
      await alerts.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-variant")),
      ),
    ).toEqual(["default", "info", "success", "warning", "error", "danger", "destructive"])

    const semanticStyles = await alerts.evaluateAll((nodes) =>
      nodes.map((node) => {
        const style = getComputedStyle(node)
        return {
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderRadius: style.borderRadius,
        }
      }),
    )
    expect(new Set(semanticStyles.map(({ backgroundColor }) => backgroundColor)).size).toBe(5)
    for (const style of semanticStyles) {
      expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
      expect(style.borderColor).not.toBe("rgba(0, 0, 0, 0)")
      expect(style.borderRadius).not.toBe("0px")
    }

    const horizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(horizontalOverflow).toBeLessThanOrEqual(1)
    expect(pageErrors).toEqual([])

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
          "aria-hidden-focus": { enabled: false },
        },
      },
    })

  })

  test("dismisses from the keyboard and restores focus", async ({ page }) => {
    await page.goto(storyUrl("ui-alert--dismissible"), {
      waitUntil: "networkidle",
    })

    const dismiss = page.getByRole("button", {
      name: "Dismiss low-stock alert",
    })
    const restore = page.getByRole("button", { name: "Restore alert" })
    await expect(dismiss).toBeVisible()
    await restore.focus()
    await page.keyboard.press("Tab")
    await expect(dismiss).toBeFocused()
    await expect(dismiss).not.toHaveCSS("box-shadow", "none")
    await dismiss.press("Enter")

    await expect(page.getByText("Alert dismissed.")).toBeVisible()
    await expect(restore).toBeFocused()
  })

  test("wraps long content, mirrors in RTL, and respects reduced motion", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(storyUrl("ui-alert--right-to-left", reducedRtlGlobals), {
      waitUntil: "networkidle",
    })

    const alert = page.getByRole("alert")
    const dismiss = page.getByRole("button", { name: "إغلاق تنبيه المخزون" })
    const alertBox = await alert.boundingBox()
    const dismissBox = await dismiss.boundingBox()
    expect(await alert.evaluate((node) => getComputedStyle(node).direction)).toBe("rtl")
    expect(alertBox).not.toBeNull()
    expect(dismissBox).not.toBeNull()
    expect(dismissBox!.x).toBeLessThan(alertBox!.x + alertBox!.width / 2)
    const transitionDuration = await dismiss.evaluate((node) =>
      getComputedStyle(node).transitionDuration
        .split(",")
        .map((duration) => Number.parseFloat(duration)),
    )
    expect(transitionDuration.every((duration) => duration <= 0.00001)).toBe(true)

    const horizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(horizontalOverflow).toBeLessThanOrEqual(1)

    await page.goto(storyUrl("ui-alert--long-and-multi-line-content"), {
      waitUntil: "networkidle",
    })
    const longAlert = page.getByRole("alert")
    await expect(longAlert).toBeVisible()
    expect(await longAlert.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(
      1,
    )
  })
})
