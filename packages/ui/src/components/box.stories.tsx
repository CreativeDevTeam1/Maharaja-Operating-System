import type { Meta, StoryObj } from "@storybook/react"
import { BoxIcon } from "./box"

const meta: Meta<typeof BoxIcon> = {
  title: "Icons/Box",
  component: BoxIcon,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof BoxIcon>

// Hover the icon to play its animation.
export const Default: Story = {}

export const Large: Story = {
  args: { size: 48 },
}
