import { expect, test, type Page, type TestInfo } from "@playwright/test"
import { checkA11y, injectAxe } from "axe-playwright"

type Direction = "ltr" | "rtl"

const storyGlobals = (direction: Direction) =>
  `theme:light;direction:${direction};contrast:normal;pointer:fine;motion:reduced`

async function openHeaderStory(
  page: Page,
  direction: Direction,
  viewport: { width: number; height: number },
  storyId = "ui-card--responsive-interactive-header",
) {
  await page.setViewportSize(viewport)
  await page.goto(
    `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(storyGlobals(direction))}`,
    { waitUntil: "domcontentloaded" },
  )
  // The first dev-server visit can trigger Vite dependency optimization and
  // an automatic iframe reload. Wait for the story contract, not the
  // transiently empty Storybook root.
  await expect(page.locator('[data-layout="interactive"]')).toBeVisible({
    timeout: 20_000,
  })
  await expect.poll(async () =>
    page.evaluate(() => document.fonts.status).catch(() => "loading"),
  ).toBe("loaded")
}

async function headerGeometry(page: Page) {
  return page.locator('[data-layout="interactive"]').evaluate((header) => {
    const heading = header.querySelector<HTMLElement>(
      '[data-slot="card-header-heading"]',
    )!
    const controls = header.querySelector<HTMLElement>(
      '[data-slot="card-header-controls"]',
    )!
    const leading = header.querySelector<HTMLElement>(
      '[data-slot="card-header-leading"]',
    )!
    const title = header.querySelector<HTMLElement>(
      '[data-slot="card-title"] h2',
    )!
    const headingRect = heading.getBoundingClientRect()
    const controlsRect = controls.getBoundingClientRect()
    const leadingRect = leading.getBoundingClientRect()
    const titleRect = title.getBoundingClientRect()
    const headerRect = header.getBoundingClientRect()
    const headerStyle = getComputedStyle(header)
    const controlsStyle = getComputedStyle(controls)

    return {
      direction: headerStyle.direction,
      flexDirection: headerStyle.flexDirection,
      flexWrap: headerStyle.flexWrap,
      header: {
        left: headerRect.left,
        right: headerRect.right,
        width: headerRect.width,
        paddingInlineEnd: Number.parseFloat(headerStyle.paddingInlineEnd),
      },
      heading: {
        left: headingRect.left,
        right: headingRect.right,
        top: headingRect.top,
        bottom: headingRect.bottom,
        width: headingRect.width,
        centerY: headingRect.top + headingRect.height / 2,
        flexGrow: getComputedStyle(heading).flexGrow,
      },
      leading: {
        top: leadingRect.top,
        bottom: leadingRect.bottom,
      },
      title: {
        top: titleRect.top,
        lineHeight: Number.parseFloat(getComputedStyle(title).lineHeight),
      },
      controls: {
        left: controlsRect.left,
        right: controlsRect.right,
        top: controlsRect.top,
        bottom: controlsRect.bottom,
        width: controlsRect.width,
        centerY: controlsRect.top + controlsRect.height / 2,
        flexWrap: controlsStyle.flexWrap,
        marginInlineStart: Number.parseFloat(controlsStyle.marginInlineStart),
      },
      scrollWidth: header.scrollWidth,
      clientWidth: header.clientWidth,
    }
  })
}

async function verifyDesktopDirection(
  page: Page,
  testInfo: TestInfo,
  direction: Direction,
) {
  await openHeaderStory(page, direction, { width: 1440, height: 800 })
  const geometry = await headerGeometry(page)

  expect(geometry.direction).toBe(direction)
  expect(geometry.flexDirection).toBe("row")
  expect(geometry.flexWrap).toBe("nowrap")
  expect(geometry.controls.flexWrap).toBe("nowrap")
  expect(
    Math.abs(geometry.heading.centerY - geometry.controls.centerY),
  ).toBeLessThan(3)
  expect(geometry.controls.marginInlineStart).toBeGreaterThan(0)
  expect(geometry.heading.flexGrow).toBe("0")
  expect(Math.abs(geometry.leading.top - geometry.title.top)).toBeLessThan(1)
  expect(geometry.leading.bottom).toBeLessThanOrEqual(
    geometry.title.top + geometry.title.lineHeight,
  )
  expect(geometry.heading.width).toBeLessThanOrEqual(
    geometry.header.width * 0.45 + 1,
  )
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth)

  if (direction === "ltr") {
    expect(geometry.heading.left).toBeLessThan(geometry.controls.left)
    expect(geometry.controls.right).toBeCloseTo(
      geometry.header.right - geometry.header.paddingInlineEnd,
      0,
    )
  } else {
    expect(geometry.heading.right).toBeGreaterThan(geometry.controls.right)
    expect(geometry.controls.left).toBeCloseTo(
      geometry.header.left + geometry.header.paddingInlineEnd,
      0,
    )
  }

  const period = page.getByRole("combobox", { name: /Period|الفترة/ })
  await period.focus()
  await expect(period).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("option").first()).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(period).toBeFocused()

  const exportButton = page.getByRole("button", { name: /Export|تصدير/ })
  await exportButton.focus()
  await expect(exportButton).toBeFocused()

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

  const desktopScreenshot = testInfo.outputPath(
    `card-header-desktop-${direction}.png`,
  )
  await page.screenshot({ path: desktopScreenshot, fullPage: true })
  await testInfo.attach(`card-header-desktop-${direction}`, {
    path: desktopScreenshot,
    contentType: "image/png",
  })
}

test("card header keeps title and controls in one mirrored desktop row", async ({
  page,
}, testInfo) => {
  await verifyDesktopDirection(page, testInfo, "ltr")
  await verifyDesktopDirection(page, testInfo, "rtl")
})

test("card header stays one row on tablet and stacks cleanly on mobile", async ({
  page,
}, testInfo) => {
  await openHeaderStory(page, "ltr", { width: 768, height: 900 })
  const tablet = await headerGeometry(page)
  expect(tablet.flexDirection).toBe("row")
  expect(tablet.flexWrap).toBe("nowrap")
  expect(
    Math.abs(tablet.heading.centerY - tablet.controls.centerY),
  ).toBeLessThan(3)
  expect(tablet.heading.flexGrow).toBe("0")
  expect(Math.abs(tablet.leading.top - tablet.title.top)).toBeLessThan(1)
  expect(tablet.leading.bottom).toBeLessThanOrEqual(
    tablet.title.top + tablet.title.lineHeight,
  )
  expect(tablet.controls.marginInlineStart).toBeGreaterThan(0)
  expect(tablet.scrollWidth).toBeLessThanOrEqual(tablet.clientWidth)

  await openHeaderStory(page, "ltr", { width: 390, height: 844 })
  const mobile = await headerGeometry(page)
  expect(mobile.flexDirection).toBe("column")
  expect(Math.abs(mobile.leading.top - mobile.title.top)).toBeLessThan(1)
  expect(mobile.leading.bottom).toBeLessThanOrEqual(
    mobile.title.top + mobile.title.lineHeight,
  )
  expect(mobile.controls.top).toBeGreaterThanOrEqual(mobile.heading.bottom)
  expect(mobile.controls.width).toBeGreaterThan(mobile.header.width * 0.9)
  expect(mobile.scrollWidth).toBeLessThanOrEqual(mobile.clientWidth)

  const mobileScreenshot = testInfo.outputPath("card-header-mobile-ltr.png")
  await page.screenshot({ path: mobileScreenshot, fullPage: true })
  await testInfo.attach("card-header-mobile-ltr", {
    path: mobileScreenshot,
    contentType: "image/png",
  })
})

test("long titles wrap without displacing edge-anchored controls", async ({
  page,
}) => {
  await openHeaderStory(
    page,
    "ltr",
    { width: 1024, height: 720 },
    "ui-card--long-interactive-header",
  )
  const geometry = await headerGeometry(page)
  const titleMetrics = await page.locator('[data-slot="card-title"] h2').evaluate(
    (title) => {
      const rect = title.getBoundingClientRect()
      const lineHeight = Number.parseFloat(getComputedStyle(title).lineHeight)
      return { height: rect.height, lineHeight }
    },
  )

  expect(geometry.flexDirection).toBe("row")
  expect(geometry.flexWrap).toBe("nowrap")
  expect(geometry.heading.width).toBeLessThanOrEqual(
    geometry.header.width * 0.45 + 1,
  )
  expect(titleMetrics.height).toBeGreaterThan(titleMetrics.lineHeight * 1.5)
  expect(geometry.controls.right).toBeCloseTo(
    geometry.header.right - geometry.header.paddingInlineEnd,
    0,
  )
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth)
})
