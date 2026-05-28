import type { Meta, StoryObj } from "@storybook/react"
import { TableSkeleton } from "./table-skeleton"

const meta: Meta<typeof TableSkeleton> = {
  title: "UI/TableSkeleton",
  component: TableSkeleton,
  tags: ["autodocs"],
  argTypes: {
    rows: { control: "number" },
    columns: { control: "number" },
    showHeader: { control: "boolean" },
  },
  args: { rows: 5, columns: 6, showHeader: true },
}

export default meta
type Story = StoryObj<typeof TableSkeleton>

export const Default: Story = {
  args: { rows: 5, columns: 6, showHeader: true },
}

export const NoHeader: Story = {
  args: { rows: 4, columns: 4, showHeader: false },
}

export const Compact: Story = {
  args: { rows: 3, columns: 3, showHeader: true },
}
