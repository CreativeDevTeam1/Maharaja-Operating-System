import type { Meta, StoryObj } from "@storybook/react"
import { ChartBarIncreasingIcon } from "./chart-bar-increasing"

const meta: Meta<typeof ChartBarIncreasingIcon> = {
  title: "Icons/ChartBarIncreasing",
  component: ChartBarIncreasingIcon,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ChartBarIncreasingIcon>

// Hover the icon to play its animation.
export const Default: Story = {}

export const Large: Story = {
  args: { size: 48 },
}
