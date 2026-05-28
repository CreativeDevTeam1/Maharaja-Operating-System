import type { Preview, Decorator } from "@storybook/react"
import React, { useEffect } from "react"
import "@maharaja/ui/globals.css"
import { Direction } from "radix-ui"

const withThemeAndDirection: Decorator = (Story, context) => {
  const theme = context.globals.theme ?? "light"
  const direction = context.globals.direction ?? "ltr"

  useEffect(() => {
    const html = document.documentElement
    html.classList.remove("light", "dark")
    html.classList.add(theme)
    html.dir = direction
    html.lang = direction === "rtl" ? "ar" : "en"
    html.style.setProperty(
      "--font-sans",
      direction === "rtl" ? "'IBM Plex Sans Arabic', sans-serif" : "'Geist', sans-serif"
    )
  }, [theme, direction])

  return (
    <Direction.DirectionProvider dir={direction as "ltr" | "rtl"}>
      <Story />
    </Direction.DirectionProvider>
  )
}

// When RTL is active, merge `parameters.ar` args over default args
const withI18nArgs: Decorator = (Story, context) => {
  const direction = context.globals.direction ?? "ltr"
  if (direction === "rtl" && context.parameters.ar) {
    context.args = { ...context.args, ...context.parameters.ar }
  }
  return <Story />
}

const preview: Preview = {
  globalTypes: {
    theme: {
      name: "Theme",
      description: "Global theme",
      defaultValue: "light",
      toolbar: {
        icon: "circlehollow",
        items: [
          { value: "light", icon: "sun", title: "Light" },
          { value: "dark", icon: "moon", title: "Dark" },
        ],
        showName: true,
        dynamicTitle: true,
      },
    },
    direction: {
      name: "Direction",
      description: "Text direction",
      defaultValue: "ltr",
      toolbar: {
        icon: "paragraph",
        items: [
          { value: "ltr", title: "LTR" },
          { value: "rtl", title: "RTL" },
        ],
        showName: true,
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    withI18nArgs,
    withThemeAndDirection,
    (Story) => (
      <>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=IBM+Plex+Sans+Arabic:wght@100;200;300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <Story />
      </>
    ),
  ],
  parameters: {
    chromatic: {
      // Capture every story across 4 modes (theme × direction). At ~204 stories
      // this is ~816 snapshots/run — well under the 5,000/mo Chromatic free
      // quota. A story that looks fine in light/LTR but breaks in dark or RTL
      // is now caught automatically.
      modes: {
        "light-ltr": { theme: "light", direction: "ltr" },
        "light-rtl": { theme: "light", direction: "rtl" },
        "dark-ltr": { theme: "dark", direction: "ltr" },
        "dark-rtl": { theme: "dark", direction: "rtl" },
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // Run axe-core against every story; Chromatic reads these results.
      element: "#storybook-root",
      config: {
        rules: [
          // Storybook stories often render in isolation without a parent landmark,
          // so the region rule produces noisy false positives. Disable it.
          { id: "region", enabled: false },
          // Storybook 8 + Radix focus-trap interaction: when a modal/dropdown
          // opens via a play() function, Storybook sets aria-hidden on
          // #storybook-root (its own root). Axe then flags focusable elements
          // inside as aria-hidden-focus violations. Real users never see this
          // because the trap is intentional and screen readers handle it via
          // the modal's role. Suppress globally.
          { id: "aria-hidden-focus", enabled: false },
        ],
      },
      options: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
    },
  },
}

export default preview
