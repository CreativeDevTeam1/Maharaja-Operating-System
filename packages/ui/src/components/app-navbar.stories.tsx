import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { AppNavbar } from "./app-navbar"

const meta = {
  title: "UI/AppNavbar",
  component: AppNavbar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { appName: "Factory Management System" },
} satisfies Meta<typeof AppNavbar>

export default meta
type Story = StoryObj<typeof meta>

export const Factory: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = canvasElement.ownerDocument.documentElement

    await userEvent.click(canvas.getByRole("button", { name: "Switch to dark mode" }))
    await expect(root).toHaveClass("dark")
    await expect(
      canvas.getByRole("button", { name: "Switch to light mode" }),
    ).toBeVisible()

    await userEvent.click(canvas.getByRole("button", { name: "Switch to Arabic" }))
    await expect(root).toHaveAttribute("dir", "rtl")
    await expect(root).toHaveAttribute("lang", "ar")
  },
}

export const LongArabicApplicationName: Story = {
  globals: { direction: "rtl" },
  args: {
    appName: "نظام إدارة عمليات المصنع والمخزون والإنتاج",
  },
}
