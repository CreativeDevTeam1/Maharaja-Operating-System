import type { Meta, StoryObj } from "@storybook/react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./chart"

const data = [
  { day: "Sun", warehouse: 42000, kitchen: 18000 },
  { day: "Mon", warehouse: 39000, kitchen: 21000 },
  { day: "Tue", warehouse: 46500, kitchen: 19500 },
  { day: "Wed", warehouse: 43000, kitchen: 24000 },
]

const meta = {
  title: "UI/Chart",
  component: ChartContainer,
  tags: ["autodocs"],
} satisfies Meta<typeof ChartContainer>

export default meta
type Story = StoryObj<typeof meta>

export const InventoryMovementByLocation: Story = {
  args: {
    config: {
      warehouse: { label: "Main Inventory", color: "var(--color-primary)" },
      kitchen: { label: "Kitchen Inventory", color: "var(--color-info)" },
    },
    className: "h-72 w-full max-w-2xl",
    children: (
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" />
        <YAxis width={54} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="warehouse" fill="var(--color-warehouse)" radius={4} />
        <Bar dataKey="kitchen" fill="var(--color-kitchen)" radius={4} />
      </BarChart>
    ),
  },
}
