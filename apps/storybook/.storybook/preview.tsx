import type { Preview, Decorator } from "@storybook/react"
import React, { useEffect } from "react"
import "@maharaja/ui/styles/globals.css"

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

  return <Story />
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
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview
