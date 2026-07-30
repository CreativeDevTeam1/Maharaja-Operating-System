import { expect, test, type Locator, type Page } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

type Direction = "ltr" | "rtl"

type OverlayCase = {
  name: string
  storyId: string
  contentSlot: string
  open: (page: Page) => Promise<void>
}

function storyUrl(id: string, direction: Direction) {
  const globals = `theme:light;direction:${direction};contrast:normal;pointer:fine;motion:reduced`
  return `/iframe.html?id=${id}&viewMode=story&globals=${encodeURIComponent(globals)}`
}

async function pinStoryToInlineEdge(page: Page, direction: Direction) {
  await page.locator("#storybook-root").evaluate((root, currentDirection) => {
    const element = root as HTMLElement
    element.style.display = "flex"
    element.style.width = "100%"
    element.style.justifyContent = currentDirection === "rtl" ? "flex-start" : "flex-end"
  }, direction)
}

async function expectInsideViewport(page: Page, content: Locator) {
  const geometry = await content.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return {
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
      top: rect.top,
      viewportHeight: window.innerHeight,
      viewportWidth: window.innerWidth,
    }
  })

  // Collision padding is applied by the positioning engine while the shared
  // width/height caps guarantee the rendered surface itself remains visible.
  // Account for fractional browser rounding at the physical viewport edge.
  expect(geometry.left).toBeGreaterThanOrEqual(-1)
  expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth + 1)
  expect(geometry.top).toBeGreaterThanOrEqual(-1)
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.viewportHeight + 1)

  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(horizontalOverflow).toBeLessThanOrEqual(1)
}

const overlayCases: OverlayCase[] = [
  {
    name: "select",
    storyId: "ui-select--with-groups",
    contentSlot: "select-content",
    open: async (page) => page.locator('[data-slot="select-trigger"]').click(),
  },
  {
    name: "popover",
    storyId: "ui-popover--minimal",
    contentSlot: "popover-content",
    open: async (page) => page.locator('[data-slot="popover-trigger"]').click(),
  },
  {
    name: "dropdown menu",
    storyId: "ui-dropdownmenu--with-shortcuts",
    contentSlot: "dropdown-menu-content",
    open: async (page) => page.locator('[data-slot="dropdown-menu-trigger"]').click(),
  },
  {
    name: "context menu",
    storyId: "ui-contextmenu--with-sub-menu",
    contentSlot: "context-menu-content",
    open: async (page) => page.locator('[data-slot="context-menu-trigger"]').click({ button: "right" }),
  },
  {
    name: "menubar",
    storyId: "ui-menubar--with-sub-menus",
    contentSlot: "menubar-content",
    open: async (page) => page.locator('[data-slot="menubar-trigger"]').first().click(),
  },
  {
    name: "hover card",
    storyId: "ui-hovercard--default",
    contentSlot: "hover-card-content",
    open: async (page) => page.locator('[data-slot="hover-card-trigger"]').hover(),
  },
  {
    name: "tooltip",
    storyId: "ui-tooltip--default",
    contentSlot: "tooltip-content",
    open: async (page) => page.locator('[data-slot="tooltip-trigger"]').hover(),
  },
  {
    name: "dialog",
    storyId: "ui-dialog--with-media",
    contentSlot: "dialog-content",
    open: async (page) => page.locator('[data-slot="dialog-trigger"]').click(),
  },
  {
    name: "alert dialog",
    storyId: "ui-alertdialog--with-media",
    contentSlot: "alert-dialog-content",
    open: async (page) => page.locator('[data-slot="alert-dialog-trigger"]').click(),
  },
]

for (const viewport of [
  { width: 360, height: 800 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  for (const direction of ["ltr", "rtl"] as const) {
    test.describe(`${viewport.width}px · ${direction}`, () => {
      for (const overlayCase of overlayCases) {
        test(`${overlayCase.name} stays inside the viewport`, async ({ page }) => {
          await page.setViewportSize(viewport)
          await page.goto(storyUrl(overlayCase.storyId, direction), {
            waitUntil: "domcontentloaded",
          })
          await expect(page.locator("#storybook-root")).toBeVisible()
          await pinStoryToInlineEdge(page, direction)

          await overlayCase.open(page)
          const content = page.locator(`[data-slot="${overlayCase.contentSlot}"]`).first()
          await expect(content).toBeVisible()
          await expect(content).toHaveCSS("direction", direction)
          await expectInsideViewport(page, content)

          await page.keyboard.press("Escape")
          await expect(content).toHaveCount(0)
        })
      }
    })
  }
}

for (const direction of ["ltr", "rtl"] as const) {
  test(`representative floating surface has no WCAG A/AA violations · ${direction}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto(storyUrl("ui-popover--minimal", direction), {
      waitUntil: "domcontentloaded",
    })
    await page.locator('[data-slot="popover-trigger"]').click()
    await expect(page.locator('[data-slot="popover-content"]')).toBeVisible()

    await injectAxe(page)
    await checkA11y(page, '[data-slot="popover-content"]', {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
    })
  })
}
