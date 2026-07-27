import { readFileSync } from "node:fs"
import { join } from "node:path"
import { expect, test } from "@playwright/test"

type StoryIndexEntry = {
  id: string
  name: string
  title: string
  type: "story" | "docs"
}

type StoryIndex = {
  entries: Record<string, StoryIndexEntry>
}

const index = JSON.parse(
  readFileSync(join(process.cwd(), "storybook-static", "index.json"), "utf8"),
) as StoryIndex

const preferredStoryNames = [
  "Default",
  "Factory",
  "OperationalAlerts",
  "OperationalNotifications",
]

const componentStories = Array.from(
  Object.values(index.entries)
    .filter((entry) => entry.type === "story" && entry.title.startsWith("UI/"))
    .reduce((components, entry) => {
      const current = components.get(entry.title)
      if (!current) {
        components.set(entry.title, entry)
        return components
      }

      const currentPriority = preferredStoryNames.indexOf(current.name)
      const nextPriority = preferredStoryNames.indexOf(entry.name)
      if (
        nextPriority !== -1 &&
        (currentPriority === -1 || nextPriority < currentPriority)
      ) {
        components.set(entry.title, entry)
      }
      return components
    }, new Map<string, StoryIndexEntry>())
    .values(),
).sort((a, b) => a.title.localeCompare(b.title))

const environments = [
  {
    name: "light-ltr",
    width: 360,
    height: 800,
    globals:
      "theme:light;direction:ltr;contrast:normal;pointer:coarse;motion:reduced",
  },
  {
    name: "dark-rtl",
    width: 768,
    height: 1024,
    globals:
      "theme:dark;direction:rtl;contrast:normal;pointer:coarse;motion:reduced",
  },
  {
    name: "forced-colors",
    width: 1024,
    height: 768,
    globals:
      "theme:light;direction:ltr;contrast:forced;pointer:fine;motion:reduced",
  },
  {
    name: "large-desktop",
    width: 1440,
    height: 900,
    globals:
      "theme:dark;direction:ltr;contrast:normal;pointer:fine;motion:full",
  },
] as const

test("visual contract inventory contains every production component", async () => {
  expect(componentStories).toHaveLength(82)
})

componentStories.forEach((story, index) => {
  const storyEnvironments = story.title === "UI/KpiCard"
    ? environments
    : [environments[index % environments.length]]

  storyEnvironments.forEach((environment) => {
    const componentName = story.title.replace("UI/", "")
    const snapshotName = `${componentName}-${environment.name}-${environment.width}.png`

    test(`${componentName} · ${story.name} · ${environment.name}`, async ({ page }) => {
      const pageErrors: string[] = []
      page.on("pageerror", (error) => pageErrors.push(error.message))

      await page.setViewportSize({
        width: environment.width,
        height: environment.height,
      })
      await page.goto(
        `/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story&globals=${encodeURIComponent(environment.globals)}`,
        { waitUntil: "networkidle" },
      )

      const root = page.locator("#storybook-root")
      await expect(root).toBeVisible()
      await page.evaluate(() => document.fonts.ready)

      const horizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(
        horizontalOverflow,
        `${componentName} overflowed the ${environment.width}px viewport`,
      ).toBeLessThanOrEqual(1)
      expect(pageErrors).toEqual([])

      await expect(root).toHaveScreenshot(snapshotName)
    })
  })
})
