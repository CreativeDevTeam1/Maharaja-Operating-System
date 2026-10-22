import type { Meta, StoryObj } from "@storybook/react"
import { LockIcon } from "./lock"

const meta: Meta<typeof LockIcon> = {
  title: "Icons/Lock",
  component: LockIcon,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof LockIcon>

// Hover the icon to play its animation.
export const Default: Story = {}

export const Large: Story = {
  args: { size: 48 },
}
