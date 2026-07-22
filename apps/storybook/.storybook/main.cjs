const path = require("path")

const monorepoRoot = path.resolve(__dirname, "../../..")

/** @type {import('@storybook/react-vite').StorybookConfig} */
const config = {
  stories: [
    "../docs/**/*.mdx",
    "../../../packages/ui/src/**/*.stories.@(ts|tsx)",
  ],
  addons: [
    "@storybook/addon-essentials",
    "@storybook/addon-onboarding",
    "@storybook/addon-interactions",
    "@storybook/addon-a11y",
    "@chromatic-com/storybook",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  async viteFinal(viteConfig) {
    const { mergeConfig } = await import("vite")
    const tailwindcss = (await import("@tailwindcss/vite")).default
    return mergeConfig(viteConfig, {
      root: monorepoRoot,
      plugins: [tailwindcss()],
      server: {
        fs: { allow: [monorepoRoot] },
        watch: {
          ignored: [
            "**/.next/**",
            "**/.tmp/**",
            "**/playwright-report/**",
            "**/storybook-static/**",
            "**/test-results/**",
          ],
        },
      },
      resolve: {
        alias: [
          // Match the exports map in packages/ui/package.json. The canonical
          // path `@maharaja/ui/globals.css` lives at src/styles/globals.css —
          // the generic regex below would mis-resolve it, so list this first.
          {
            find: "@maharaja/ui/globals.css",
            replacement: path.join(monorepoRoot, "packages/ui/src/styles/globals.css"),
          },
          {
            find: /^@maharaja\/ui\/(.+)$/,
            replacement: path.join(monorepoRoot, "packages/ui/src/$1"),
          },
          {
            find: "@maharaja/ui",
            replacement: path.join(monorepoRoot, "packages/ui/src"),
          },
          {
            find: "@maharaja/design-system",
            replacement: path.join(monorepoRoot, "packages/design-system/src"),
          },
        ],
      },
    })
  },
}

module.exports = config
