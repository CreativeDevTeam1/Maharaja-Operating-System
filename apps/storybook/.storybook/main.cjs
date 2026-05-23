const path = require("path")

const monorepoRoot = path.resolve(__dirname, "../../..")

/** @type {import('@storybook/react-vite').StorybookConfig} */
const config = {
  stories: [
    "../../../packages/ui/src/**/*.stories.@(ts|tsx)",
  ],
  addons: [
    "@storybook/addon-essentials",
    "@storybook/addon-onboarding",
    "@storybook/addon-interactions",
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
      },
      resolve: {
        alias: [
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
