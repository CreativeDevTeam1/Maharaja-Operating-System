import { expect, test } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

const storyId = "ui-filtermultiselect--default"

function storyUrl(direction: "ltr" | "rtl") {
  const globals = `theme:light;direction:${direction};contrast:normal;pointer:fine;motion:reduced`
  return `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(globals)}`
}

const copy = {
  ltr: {
    trigger: "Refinements",
    placeholder: "All lines",
    partial: "Partial only",
    waiting: "Waiting confirmation",
    discrepancy: "Discrepancy only",
    clear: "Clear refinements",
    summary: "2 refinements",
  },
  rtl: {
    trigger: "عوامل التصفية",
    placeholder: "كل الأصناف",
    partial: "الجزئية فقط",
    waiting: "بانتظار التأكيد",
    discrepancy: "الاختلافات فقط",
    clear: "مسح عوامل التصفية",
    summary: "2 عوامل تصفية",
  },
} as const

for (const direction of ["ltr", "rtl"] as const) {
  const t = copy[direction]

  test(`filter multi-select replaces toggle switches · ${direction}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.goto(storyUrl(direction), { waitUntil: "domcontentloaded" })
    await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

    // `exact` matters: "Clear refinements" would otherwise match by substring.
    const trigger = page.getByRole("button", { name: t.trigger, exact: true })
    await expect(trigger).toBeVisible()
    await expect(trigger).toHaveAttribute("data-slot", "filter-multi-select-trigger")

    // The whole point of this control: it is not a switch.
    await expect(page.getByRole("switch")).toHaveCount(0)

    // The Default story's play function leaves the control cleared.
    await expect(trigger).toHaveText(t.placeholder)

    await trigger.click()
    const content = page.locator('[data-slot="filter-multi-select-content"]')
    await expect(content).toBeVisible()

    // Options are real checkboxes inside a labelled group.
    const group = content.getByRole("group", { name: t.trigger })
    await expect(group).toBeVisible()
    await expect(content.getByRole("checkbox")).toHaveCount(3)

    // Selections are independent and combinable.
    await content.getByRole("checkbox", { name: t.partial }).click()
    await expect(trigger).toHaveText(t.partial)
    await content.getByRole("checkbox", { name: t.discrepancy }).click()
    await expect(trigger).toHaveText(t.summary)
    await expect(content.getByRole("checkbox", { name: t.waiting })).not.toBeChecked()

    // The panel is portalled to the body, so direction comes from the document.
    // The control uses logical properties only, so this is what must be right.
    await expect(content).toHaveCSS("direction", direction)

    // The panel stays fully on screen in both directions.
    const bounds = await content.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1024)

    await injectAxe(page)
    await checkA11y(page, '[data-slot="filter-multi-select-content"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
    })

    // Clearing returns to the unfiltered summary.
    await content.getByRole("button", { name: t.clear }).click()
    await expect(trigger).toHaveText(t.placeholder)

    // Escape closes and returns focus to the trigger.
    await page.keyboard.press("Escape")
    await expect(content).toBeHidden()
    await expect(trigger).toBeFocused()
  })
}

test("filter multi-select is fully operable from the keyboard", async ({ page }) => {
  await page.goto(storyUrl("ltr"), { waitUntil: "domcontentloaded" })
  await expect(page.locator('[data-play-complete="true"]')).toBeAttached()

  const trigger = page.getByRole("button", { name: copy.ltr.trigger, exact: true })
  await trigger.focus()
  await expect(trigger).toBeFocused()

  // The trigger opens from the keyboard alone.
  await page.keyboard.press("Enter")
  const content = page.locator('[data-slot="filter-multi-select-content"]')
  await expect(content).toBeVisible()

  // Tab reaches an option checkbox inside the panel; Space toggles it. We match
  // whichever option focus lands on rather than assuming Radix's entry point.
  const focusedOption = content.locator('[role="checkbox"]:focus')
  await page.keyboard.press("Tab")
  await expect(focusedOption).toHaveCount(1)

  const firstName = await focusedOption.evaluate(
    (element) => element.closest("label")?.textContent?.trim() ?? "",
  )
  await page.keyboard.press("Space")
  await expect(focusedOption).toBeChecked()
  await expect(trigger).toHaveText(firstName)

  // Focus remains visible as it moves through the options.
  const focusRing = await focusedOption.evaluate((element) => {
    const style = getComputedStyle(element)
    return { boxShadow: style.boxShadow, outlineStyle: style.outlineStyle }
  })
  expect(focusRing.boxShadow !== "none" || focusRing.outlineStyle !== "none").toBe(true)

  // A second option is independently selectable.
  await page.keyboard.press("Tab")
  await expect(focusedOption).toHaveCount(1)
  await page.keyboard.press("Space")
  await expect(focusedOption).toBeChecked()
  await expect(trigger).toHaveText(copy.ltr.summary)

  await page.keyboard.press("Escape")
  await expect(content).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("disabled filter multi-select cannot be opened", async ({ page }) => {
  await page.goto(
    `/iframe.html?id=ui-filtermultiselect--disabled&viewMode=story&globals=${encodeURIComponent(
      "theme:light;direction:ltr;contrast:normal;pointer:fine;motion:reduced",
    )}`,
    { waitUntil: "domcontentloaded" },
  )

  const trigger = page.getByRole("button", { name: copy.ltr.trigger })
  await expect(trigger).toBeDisabled()
  await trigger.click({ force: true })
  await expect(page.locator('[data-slot="filter-multi-select-content"]')).toHaveCount(0)
})
