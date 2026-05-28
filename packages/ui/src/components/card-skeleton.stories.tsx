import type { Meta, StoryObj } from "@storybook/react"
import { CardSkeleton } from "./card-skeleton"

const meta: Meta<typeof CardSkeleton> = {
  title: "UI/CardSkeleton",
  component: CardSkeleton,
  tags: ["autodocs"],
  argTypes: {
    lines: { control: "number" },
    showHeader: { control: "boolean" },
    showMedia: { control: "boolean" },
  },
  args: { lines: 3, showHeader: true, showMedia: false },
}

export default meta
type Story = StoryObj<typeof CardSkeleton>

export const Default: Story = {
  args: { lines: 3, showHeader: true },
}

export const WithMedia: Story = {
  args: { lines: 2, showHeader: true, showMedia: true },
}

export const NoHeader: Story = {
  args: { lines: 4, showHeader: false },
}

export const Grid: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-4 w-[640px]">
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </div>
  ),
}
