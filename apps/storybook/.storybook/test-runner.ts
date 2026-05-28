import type { TestRunnerConfig } from "@storybook/test-runner"
import { getStoryContext } from "@storybook/test-runner"
import { injectAxe, checkA11y } from "axe-playwright"

type AxeRule = { id: string; enabled?: boolean }
type A11yParams = {
  disable?: boolean
  element?: string
  config?: { rules?: AxeRule[] }
  options?: Record<string, unknown>
}

const config: TestRunnerConfig = {
  async preVisit(page) {
    await injectAxe(page)
  },
  async postVisit(page, context) {
    const storyContext = await getStoryContext(page, context)
    const a11yParams = storyContext.parameters?.a11y as A11yParams | undefined

    if (a11yParams?.disable) return

    // Convert Storybook addon-a11y's array form into axe.run's object form.
    // configureAxe (axe.configure) only works for user-defined rules; disabling
    // built-in rules at runtime requires axe.run's `rules` option via axeOptions.
    const rulesObject: Record<string, { enabled: boolean }> = {}
    for (const rule of a11yParams?.config?.rules ?? []) {
      if (rule.enabled === false) rulesObject[rule.id] = { enabled: false }
    }

    await checkA11y(page, a11yParams?.element ?? "#storybook-root", {
      detailedReport: true,
      detailedReportOptions: { html: true },
      axeOptions: {
        ...(a11yParams?.options ?? {}),
        ...(Object.keys(rulesObject).length > 0 ? { rules: rulesObject } : {}),
      } as never,
    })
  },
}

export default config
