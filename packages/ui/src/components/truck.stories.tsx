import type { Meta, StoryObj } from "@storybook/react"
import { TruckIcon } from "./truck"

const meta: Meta<typeof TruckIcon> = {
  title: "Icons/Truck",
  component: TruckIcon,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof TruckIcon>

// Hover the icon to play its animation.
export const Default: Story = {}

export const Large: Story = {
  args: { size: 48 },
}
