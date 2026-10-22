import type { Meta, StoryObj } from "@storybook/react"
import { UsersIcon } from "./users"

const meta: Meta<typeof UsersIcon> = {
  title: "Icons/Users",
  component: UsersIcon,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof UsersIcon>

// Hover the icon to play its animation.
export const Default: Story = {}

export const Large: Story = {
  args: { size: 48 },
}
