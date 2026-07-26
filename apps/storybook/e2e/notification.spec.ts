import { expect, test } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

const ltrGlobals =
  "theme:light;direction:ltr;contrast:normal;pointer:fine;motion:full"
const rtlGlobals =
  "theme:dark;direction:rtl;contrast:normal;pointer:fine;motion:reduced"

function storyUrl(id: string, globals = ltrGlobals) {
  return `/iframe.html?id=${id}&viewMode=story&globals=${encodeURIComponent(globals)}`
}

test.describe("global notification manager", () => {
  test("queues events emitted before the root Sonner host subscribes", async ({
    page,
  }) => {
    await page.goto(
      storyUrl("ui-apptoaster--provider-readiness-queue"),
      { waitUntil: "networkidle" },
    )

    const toast = page.getByTestId("provider-readiness-regression")
    await expect(toast).toBeVisible()
    await expect(toast).toContainText("Provider readiness restored")
    await page.waitForTimeout(500)
    await expect(toast).toBeVisible()
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(1)
  })

  test("keeps declarative success visible after page state cleanup", async ({
    page,
  }) => {
    await page.goto(
      storyUrl("ui-apptoaster--declarative-success-cleanup"),
      { waitUntil: "networkidle" },
    )
    await page.getByRole("button", { name: "Save and clear page state" }).click()

    const success = page.getByTestId("declarative-success-cleanup")
    await expect(success).toBeVisible()
    await page.waitForTimeout(250)
    await expect(success).toBeVisible()
    await expect(success).toHaveCount(0, { timeout: 2_000 })
  })

  test("keeps alert and success stacks independent in LTR", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto(
      storyUrl("ui-apptoaster--multiple-stacked-notifications"),
      { waitUntil: "networkidle" },
    )
    await page.getByRole("button", { name: "Show stacked notifications" }).click()

    const top = page.locator(
      "[data-sonner-toaster][data-y-position='top'][data-x-position='right']",
    )
    const bottom = page.locator(
      "[data-sonner-toaster][data-y-position='bottom'][data-x-position='right']",
    )
    await expect(top.locator("[data-sonner-toast]")).toHaveCount(3)
    await expect(bottom.locator("[data-sonner-toast]")).toHaveCount(2)
    await expect(page.locator("[data-slot='alert']")).toHaveCount(0)

    const visualContracts = await page
      .locator("[data-sonner-toast]")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const box = node.getBoundingClientRect()
          const style = getComputedStyle(node)
          return {
            background: style.backgroundColor,
            border: style.borderColor,
            left: box.left,
            right: box.right,
            radius: style.borderRadius,
          }
        }),
      )
    for (const contract of visualContracts) {
      expect(contract.background).not.toBe("rgba(0, 0, 0, 0)")
      expect(contract.border).not.toBe("rgba(0, 0, 0, 0)")
      expect(contract.radius).not.toBe("0px")
      expect(contract.left).toBeGreaterThanOrEqual(0)
      expect(contract.right).toBeLessThanOrEqual(360)
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(1)

    const topBoxes = await top.locator("[data-sonner-toast]").evaluateAll((nodes) =>
      nodes
        .map((node) => {
          const box = node.getBoundingClientRect()
          return { top: box.top, bottom: box.bottom }
        })
        .sort((a, b) => a.top - b.top),
    )
    for (let index = 1; index < topBoxes.length; index += 1) {
      expect(topBoxes[index].top).toBeGreaterThanOrEqual(topBoxes[index - 1].bottom)
    }

    await page.keyboard.press("Alt+KeyN")
    await expect(top).toBeFocused()

    await top
      .getByRole("button", { name: "Dismiss notification" })
      .first()
      .click()
    await expect(top.locator("[data-sonner-toast]")).toHaveCount(2)

    await injectAxe(page)
    await checkA11y(page, undefined, {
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

  test("persists critical alerts and pauses success auto-dismiss on hover", async ({
    page,
  }) => {
    await page.goto(
      storyUrl("ui-apptoaster--persistent-and-auto-dismiss"),
      { waitUntil: "networkidle" },
    )
    await page.getByRole("button", { name: "Compare lifetimes" }).click()

    const persistent = page.getByTestId("persistent-alert")
    const temporary = page.getByTestId("temporary-success")
    await expect(persistent).toBeVisible()
    await expect(temporary).toBeVisible()

    await temporary.hover()
    await page.waitForTimeout(1_700)
    await expect(temporary).toBeVisible()

    await page.mouse.move(0, 0)
    await expect(temporary).toHaveCount(0, { timeout: 3_000 })
    await expect(persistent).toBeVisible()

    await persistent
      .getByRole("button", { name: "Dismiss notification" })
      .click()
    await expect(persistent).toHaveCount(0)
  })

  test("resolves both channels correctly in RTL and LTR", async ({
    page,
  }) => {
    await page.goto(
      storyUrl("ui-apptoaster--multiple-stacked-notifications", rtlGlobals),
      { waitUntil: "networkidle" },
    )
    await page.getByRole("button", { name: "Show stacked notifications" }).click()

    const rtlTop = page.locator(
      "[data-sonner-toaster][data-y-position='top'][data-x-position='left']",
    )
    const rtlBottom = page.locator(
      "[data-sonner-toaster][data-y-position='bottom'][data-x-position='left']",
    )
    await expect(rtlTop.locator("[data-sonner-toast]")).toHaveCount(3)
    await expect(rtlBottom.locator("[data-sonner-toast]")).toHaveCount(2)
    await expect(rtlTop).toHaveAttribute("dir", "rtl")

    const alertBox = await rtlTop.locator("[data-sonner-toast]").first().boundingBox()
    const closeBox = await rtlTop
      .getByRole("button", {
        name: "\u0625\u063a\u0644\u0627\u0642 \u0627\u0644\u0625\u0634\u0639\u0627\u0631",
      })
      .first()
      .boundingBox()
    expect(alertBox).not.toBeNull()
    expect(closeBox).not.toBeNull()
    expect(closeBox!.x).toBeLessThan(alertBox!.x + alertBox!.width / 2)

  })

  test("keeps long Approval Queue content, actions, and controls aligned", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })

    for (const scenario of [
      {
        globals: ltrGlobals,
        button: "Show approval alert",
        xPosition: "right",
        rtl: false,
      },
      {
        globals: rtlGlobals,
        button: "\u0639\u0631\u0636 \u062a\u0646\u0628\u064a\u0647 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0627\u062a",
        xPosition: "left",
        rtl: true,
      },
    ]) {
      await page.goto(
        storyUrl("ui-apptoaster--approval-queue-action", scenario.globals),
        { waitUntil: "networkidle" },
      )
      await page.getByRole("button", { name: scenario.button }).click()

      const stack = page.locator(
        `[data-sonner-toaster][data-x-position='${scenario.xPosition}']`,
      )
      const toast = stack.getByTestId("approval-queue-layout")
      const icon = toast.locator("[data-icon]")
      const content = toast.locator("[data-content]")
      const actions = toast.locator("[data-slot='notification-actions']")
      const close = toast.getByRole("button", {
        name: scenario.rtl
          ? "\u0625\u063a\u0644\u0627\u0642 \u0627\u0644\u0625\u0634\u0639\u0627\u0631"
          : "Dismiss notification",
      })
      const cta = actions.getByRole("button")

      await expect(toast).toBeVisible()
      await expect(actions).toBeVisible()
      await expect(cta).toBeVisible()
      await expect(toast.locator("[data-description]")).toHaveCSS(
        "overflow-wrap",
        "anywhere",
      )

      const boxes = await Promise.all([
        toast.boundingBox(),
        icon.boundingBox(),
        content.boundingBox(),
        actions.boundingBox(),
        close.boundingBox(),
        cta.boundingBox(),
      ])
      const [toastBox, iconBox, contentBox, actionsBox, closeBox, ctaBox] = boxes
      for (const box of boxes) expect(box).not.toBeNull()

      expect(actionsBox!.y).toBeGreaterThanOrEqual(contentBox!.y + contentBox!.height)
      expect(ctaBox!.x).toBeGreaterThanOrEqual(toastBox!.x)
      expect(ctaBox!.x + ctaBox!.width).toBeLessThanOrEqual(
        toastBox!.x + toastBox!.width,
      )
      expect(closeBox!.y + closeBox!.height).toBeLessThanOrEqual(
        contentBox!.y + contentBox!.height,
      )
      if (scenario.rtl) {
        expect(iconBox!.x).toBeGreaterThan(contentBox!.x)
        expect(closeBox!.x).toBeLessThan(toastBox!.x + toastBox!.width / 2)
      } else {
        expect(iconBox!.x).toBeLessThan(contentBox!.x)
        expect(closeBox!.x).toBeGreaterThan(toastBox!.x + toastBox!.width / 2)
      }

      await expect(stack.locator("xpath=..")).toHaveAttribute(
        "aria-live",
        "polite",
      )
    }
  })

  test("preserves notifications and active timers while route content unmounts", async ({
    page,
  }) => {
    await page.goto(
      storyUrl("ui-apptoaster--navigation-persistence"),
      { waitUntil: "networkidle" },
    )
    await expect(page.getByTestId("route-persistent-alert")).toBeVisible()

    await page.getByRole("button", { name: "Navigate to inventory" }).click()
    await expect(page.getByTestId("simulated-route")).toBeVisible()
    await expect(page).toHaveURL(/storybook-route=inventory/)
    await expect(page.getByTestId("route-persistent-alert")).toBeVisible()
    await expect(page.getByTestId("route-persistent-success")).toBeVisible()

    await expect(page.getByTestId("route-persistent-success")).toHaveCount(0, {
      timeout: 3_000,
    })
    await expect(page.getByTestId("route-persistent-alert")).toBeVisible()
  })
})
