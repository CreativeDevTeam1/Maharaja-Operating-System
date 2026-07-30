import { expect, test, type Page, type TestInfo } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

type Direction = "ltr" | "rtl"
type Theme = "light" | "dark"

type StickyProbe = {
  container: { left: number; right: number; scrollLeft: number }
  middleLeft: number
  startLeft: number
  startRight: number
  endLeft: number
  endRight: number
  surfaces: {
    row: string
    start: string
    end: string
    startHeader: string
    endHeader: string
  }
  alpha: {
    row: number
    start: number
    end: number
    startHeader: number
    endHeader: number
  }
  opacity: {
    row: string
    start: string
    end: string
  }
  positions: {
    start: string
    end: string
    startHeader: string
    endHeader: string
  }
  zIndexes: {
    start: string
    end: string
    startHeader: string
    endHeader: string
  }
}

const storyGlobals = (direction: Direction, theme: Theme) =>
  `theme:${theme};direction:${direction};contrast:normal;pointer:fine;motion:reduced`

async function openStickyStory(
  page: Page,
  direction: Direction,
  theme: Theme,
) {
  await page.setViewportSize({ width: 720, height: 720 })
  await page.goto(
    `/iframe.html?id=ui-table--sticky-identity-column&viewMode=story&globals=${encodeURIComponent(storyGlobals(direction, theme))}`,
    { waitUntil: "domcontentloaded" },
  )
  await expect(page.locator("#storybook-root")).toBeVisible()
  await expect(page.locator('[data-slot="table-container"]')).toBeVisible()
  await expect.poll(async () =>
    page.evaluate(() => document.fonts.status).catch(() => "loading"),
  ).toBe("loaded")
}

async function probeStickySurfaces(page: Page): Promise<StickyProbe> {
  return page.evaluate(() => {
    const container = document.querySelector<HTMLElement>(
      '[data-slot="table-container"]',
    )!
    const firstRow = document.querySelector<HTMLElement>(
      '[data-slot="table-body"] [data-slot="table-row"]',
    )!
    const start = firstRow.querySelector<HTMLElement>(
      '[data-sticky="start"]',
    )!
    const end = firstRow.querySelector<HTMLElement>('[data-sticky="end"]')!
    const middle = firstRow.querySelectorAll<HTMLElement>(
      '[data-slot="table-cell"]',
    )[1]
    const startHeader = document.querySelector<HTMLElement>(
      '[data-slot="table-head"][data-sticky="start"]',
    )!
    const endHeader = document.querySelector<HTMLElement>(
      // TableActionHead overrides data-slot, so match the sticky <th> itself.
      'th[data-sticky="end"]',
    )!

    const alpha = (element: HTMLElement) => {
      const color = getComputedStyle(element).backgroundColor
      const canvas = document.createElement("canvas")
      canvas.width = 1
      canvas.height = 1
      const context = canvas.getContext("2d", { willReadFrequently: true })!
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = "rgba(0, 0, 0, 0)"
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      return context.getImageData(0, 0, 1, 1).data[3]
    }

    const rect = (element: HTMLElement) => element.getBoundingClientRect()
    const containerRect = rect(container)
    const startRect = rect(start)
    const endRect = rect(end)
    const styles = {
      row: getComputedStyle(firstRow),
      start: getComputedStyle(start),
      end: getComputedStyle(end),
      startHeader: getComputedStyle(startHeader),
      endHeader: getComputedStyle(endHeader),
    }

    return {
      container: {
        left: containerRect.left,
        right: containerRect.right,
        scrollLeft: container.scrollLeft,
      },
      middleLeft: rect(middle).left,
      startLeft: startRect.left,
      startRight: startRect.right,
      endLeft: endRect.left,
      endRight: endRect.right,
      surfaces: {
        row: styles.row.backgroundColor,
        start: styles.start.backgroundColor,
        end: styles.end.backgroundColor,
        startHeader: styles.startHeader.backgroundColor,
        endHeader: styles.endHeader.backgroundColor,
      },
      alpha: {
        row: alpha(firstRow),
        start: alpha(start),
        end: alpha(end),
        startHeader: alpha(startHeader),
        endHeader: alpha(endHeader),
      },
      opacity: {
        row: styles.row.opacity,
        start: styles.start.opacity,
        end: styles.end.opacity,
      },
      positions: {
        start: styles.start.position,
        end: styles.end.position,
        startHeader: styles.startHeader.position,
        endHeader: styles.endHeader.position,
      },
      zIndexes: {
        start: styles.start.zIndex,
        end: styles.end.zIndex,
        startHeader: styles.startHeader.zIndex,
        endHeader: styles.endHeader.zIndex,
      },
    }
  })
}

function expectOpaqueSurface(probe: StickyProbe) {
  for (const alpha of Object.values(probe.alpha)) expect(alpha).toBe(255)
  expect(probe.opacity).toEqual({ row: "1", start: "1", end: "1" })
  expect(probe.surfaces.start).toBe(probe.surfaces.row)
  expect(probe.surfaces.end).toBe(probe.surfaces.row)
  for (const position of Object.values(probe.positions)) {
    expect(position).toBe("sticky")
  }
  for (const zIndex of Object.values(probe.zIndexes)) {
    expect(zIndex).not.toBe("auto")
  }
}

async function verifyDirection(
  page: Page,
  testInfo: TestInfo,
  direction: Direction,
  theme: Theme,
) {
  await openStickyStory(page, direction, theme)

  const container = page.locator('[data-slot="table-container"]')
  const firstRow = page.locator(
    '[data-slot="table-body"] [data-slot="table-row"]',
  ).first()
  const start = firstRow.locator('[data-sticky="start"]')
  const end = firstRow.locator('[data-sticky="end"]')

  await expect(start).toHaveAttribute("data-sticky-surface", "opaque")
  await expect(end).toHaveAttribute("data-sticky-surface", "opaque")

  const before = await probeStickySurfaces(page)
  expectOpaqueSurface(before)
  expect(before.container.right - before.container.left).toBeLessThan(
    await container.evaluate((element) => element.scrollWidth),
  )

  if (direction === "ltr") {
    expect(Math.abs(before.startLeft - before.container.left)).toBeLessThanOrEqual(2)
    expect(Math.abs(before.endRight - before.container.right)).toBeLessThanOrEqual(20)
  } else {
    expect(Math.abs(before.startRight - before.container.right)).toBeLessThanOrEqual(20)
    expect(Math.abs(before.endLeft - before.container.left)).toBeLessThanOrEqual(2)
  }

  await container.evaluate((element, dir) => {
    const distance = element.scrollWidth - element.clientWidth
    element.scrollLeft = dir === "rtl" ? -distance : distance
  }, direction)
  await expect.poll(() => container.evaluate((element) => element.scrollLeft))
    .not.toBe(0)

  const after = await probeStickySurfaces(page)
  expectOpaqueSurface(after)
  expect(Math.abs(after.startLeft - before.startLeft)).toBeLessThanOrEqual(2)
  expect(Math.abs(after.endLeft - before.endLeft)).toBeLessThanOrEqual(2)
  expect(Math.abs(after.middleLeft - before.middleLeft)).toBeGreaterThan(100)

  await firstRow.hover()
  const hovered = await probeStickySurfaces(page)
  expectOpaqueSurface(hovered)
  expect(hovered.surfaces.row).not.toBe(before.surfaces.row)

  const action = end.locator('[data-slot="table-action-button"]')
  await action.focus()
  await expect(action).toBeFocused()
  const focusStyle = await action.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      focusVisible: element.matches(":focus-visible"),
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
    }
  })
  expect(focusStyle.focusVisible).toBe(true)
  expect(
    focusStyle.boxShadow !== "none" || focusStyle.outlineStyle !== "none",
  ).toBe(true)

  await injectAxe(page)
  await checkA11y(page, undefined, {
    axeOptions: {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    },
    includedImpacts: ["serious", "critical"],
  })

  await testInfo.attach(`sticky-columns-${direction}-${theme}`, {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  })
}

test("sticky start and action columns stay opaque while scrolling and hovering", async ({
  page,
}, testInfo) => {
  await verifyDirection(page, testInfo, "ltr", "light")
  await verifyDirection(page, testInfo, "rtl", "dark")
})

