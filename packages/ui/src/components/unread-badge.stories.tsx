import type { Meta, StoryObj } from "@storybook/react"
import { UnreadBadge } from "./unread-badge"

const meta: Meta<typeof UnreadBadge> = {
  title: "UI/UnreadBadge",
  component: UnreadBadge,
  tags: ["autodocs"],
  argTypes: {
    count: { control: "number" },
    max: { control: "number" },
    tone: { control: "select", options: ["primary", "danger", "neutral"] },
    asDot: { control: "boolean" },
  },
  args: { count: 5 },
}

export default meta
type Story = StoryObj<typeof UnreadBadge>

export const Default: Story = {
  args: { count: 5 },
}

export const Overflow: Story = {
  args: { count: 120, max: 99 },
}

export const AllTones: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <UnreadBadge count={3} tone="primary" />
      <UnreadBadge count={7} tone="danger" />
      <UnreadBadge count={2} tone="neutral" />
    </div>
  ),
}

export const AsDot: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <UnreadBadge count={1} asDot tone="primary" />
      <UnreadBadge count={1} asDot tone="danger" />
      <UnreadBadge count={1} asDot tone="neutral" />
    </div>
  ),
}
