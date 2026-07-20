import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import { DirectionToggle } from "./direction-toggle"

const meta = {
  title: "UI/DirectionToggle",
  component: DirectionToggle,
  tags: ["autodocs"],
} satisfies Meta<typeof DirectionToggle>

export default meta
type Story = StoryObj<typeof meta>

export const Compact: Story = {
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button")
    await userEvent.click(button)
    await expect(document.documentElement).toHaveAttribute("dir", "rtl")
  },
}

export const FullLabel: Story = {
  args: { compact: false, size: "default", variant: "outline" },
}
