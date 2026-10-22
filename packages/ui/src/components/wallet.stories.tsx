import type { Meta, StoryObj } from "@storybook/react"
import { WalletIcon } from "./wallet"

const meta: Meta<typeof WalletIcon> = {
  title: "Icons/Wallet",
  component: WalletIcon,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof WalletIcon>

// Hover the icon to play its animation.
export const Default: Story = {}

export const Large: Story = {
  args: { size: 48 },
}
