import type { Meta, StoryObj } from "@storybook/react"
import { CookingPotIcon } from "./cooking-pot"

const meta: Meta<typeof CookingPotIcon> = {
  title: "Icons/CookingPot",
  component: CookingPotIcon,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof CookingPotIcon>

// Hover the icon to play its animation.
export const Default: Story = {}

export const Large: Story = {
  args: { size: 48 },
}
