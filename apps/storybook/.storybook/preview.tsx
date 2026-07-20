import type { Preview, Decorator } from "@storybook/react"
import React, { useEffect } from "react"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@fontsource-variable/cairo"
import "@maharaja/ui/globals.css"
import { DirectionProvider } from "@maharaja/ui/components/direction"
import { AppPreferencesProvider } from "@maharaja/ui/providers/app-preferences-provider"
import { ThemeProvider } from "@maharaja/ui/providers/theme-provider"

const withThemeAndDirection: Decorator = (Story, context) => {
  const theme = context.globals.theme ?? "light"
  const direction = context.globals.direction ?? "ltr"
  const contrast = context.globals.contrast ?? "normal"
  const pointer = context.globals.pointer ?? "fine"
  const motion = context.globals.motion ?? "full"

  useEffect(() => {
    const html = document.documentElement
    html.classList.remove("light", "dark")
    html.classList.add(theme)
    html.classList.toggle("forced-colors-preview", contrast === "forced")
    html.classList.toggle("coarse-pointer-preview", pointer === "coarse")
    html.classList.toggle("reduced-motion-preview", motion === "reduced")
    html.dir = direction
    html.lang = direction === "rtl" ? "ar" : "en"
    html.style.setProperty("--font-sans", "'Geist Variable', sans-serif")
    html.style.setProperty("--font-mono", "'Geist Mono Variable', monospace")
    html.style.setProperty("--font-arabic", "'Cairo Variable', sans-serif")
  }, [theme, direction, contrast, pointer, motion])

  return (
    <ThemeProvider key={`theme-${theme}`} initialTheme={theme as "light" | "dark"}>
      <AppPreferencesProvider
        key={`language-${direction}`}
        initialLanguage={direction === "rtl" ? "ar" : "en"}
      >
        <DirectionProvider dir={direction as "ltr" | "rtl"}>
          <Story />
        </DirectionProvider>
      </AppPreferencesProvider>
    </ThemeProvider>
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
    contrast: {
      name: "Contrast",
      description: "Normal or forced-colors preview",
      defaultValue: "normal",
      toolbar: {
        icon: "contrast",
        items: [
          { value: "normal", title: "Normal" },
          { value: "forced", title: "Forced colors" },
        ],
        showName: true,
        dynamicTitle: true,
      },
    },
    pointer: {
      name: "Pointer",
      description: "Fine or coarse pointer contract",
      defaultValue: "fine",
      toolbar: {
        icon: "cursor",
        items: [
          { value: "fine", title: "Fine pointer" },
          { value: "coarse", title: "Coarse pointer" },
        ],
        showName: true,
        dynamicTitle: true,
      },
    },
    motion: {
      name: "Motion",
      description: "Full or reduced motion contract",
      defaultValue: "full",
      toolbar: {
        icon: "lightning",
        items: [
          { value: "full", title: "Full motion" },
          { value: "reduced", title: "Reduced motion" },
        ],
        showName: true,
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    withI18nArgs,
    withThemeAndDirection,
  ],
  parameters: {
    chromatic: {
      // Capture every production-backed story across the eight supported visual
      // environments. Theme/direction drift, forced-color regressions, coarse
      // pointer behavior, and reduced-motion behavior share one specification.
      modes: {
        "light-ltr": { theme: "light", direction: "ltr" },
        "light-rtl": { theme: "light", direction: "rtl" },
        "dark-ltr": { theme: "dark", direction: "ltr" },
        "dark-rtl": { theme: "dark", direction: "rtl" },
        "forced-colors-ltr": { theme: "light", direction: "ltr", contrast: "forced" },
        "forced-colors-rtl": { theme: "light", direction: "rtl", contrast: "forced" },
        "coarse-pointer-ltr": { theme: "light", direction: "ltr", pointer: "coarse" },
        "reduced-motion-rtl": { theme: "dark", direction: "rtl", motion: "reduced" },
      },
    },
    viewport: {
      viewports: {
        mobile: {
          name: "Mobile · 360",
          styles: { width: "360px", height: "800px" },
        },
        tablet: {
          name: "Tablet · 768",
          styles: { width: "768px", height: "1024px" },
        },
        desktop: {
          name: "Desktop · 1024",
          styles: { width: "1024px", height: "768px" },
        },
        largeDesktop: {
          name: "Large desktop · 1440",
          styles: { width: "1440px", height: "900px" },
        },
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
