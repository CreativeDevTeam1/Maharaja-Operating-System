import type { Meta, StoryObj } from "@storybook/react"
import { Label, Pie, PieChart } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, chartColorPreset, type ChartConfig } from "./chart"

const data = [
  { status: "approved", count: 68, fill: "var(--color-approved)" },
  { status: "pending", count: 9, fill: "var(--color-pending)" },
  { status: "rejected", count: 7, fill: "var(--color-rejected)" },
  { status: "escalated", count: 3, fill: "var(--color-escalated)" },
]
const config = {
  approved: { label: "Approved", color: chartColorPreset.semantic.success },
  pending: { label: "Pending", color: chartColorPreset.semantic.warning },
  rejected: { label: "Rejected", color: chartColorPreset.semantic.destructive },
  escalated: { label: "Escalated", color: chartColorPreset.semantic.info },
} satisfies ChartConfig

const meta = {
  title: "Charts/Pie and Donut",
  component: ChartContainer,
  tags: ["autodocs", "charts"],
  parameters: { docs: { description: { component: "Use pie or donut charts for a small part-to-whole distribution. Prefer bars when precise comparison matters, and avoid more than five segments." } } },
} satisfies Meta<typeof ChartContainer>
export default meta
type Story = StoryObj<typeof meta>

export const DonutWithTotal: Story = {
  args: { config, children: null },
  render: () => (
    <ChartContainer config={config} className="h-72 w-full max-w-xl aspect-auto" aria-label="Approval decisions by status">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="status" hideLabel />} />
        <Pie data={data} dataKey="count" nameKey="status" innerRadius={58} outerRadius={90} paddingAngle={2} stroke={chartColorPreset.surface.background}>
          <Label value="87 decisions" position="center" className="fill-foreground text-sm font-medium" />
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="status" className="flex-wrap" />} />
      </PieChart>
    </ChartContainer>
  ),
}

export const SimplePie: Story = {
  args: { config, children: null },
  render: () => (
    <ChartContainer config={config} className="h-72 w-full max-w-xl aspect-auto" aria-label="Approval share by status">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="status" indicator="line" />} />
        <Pie data={data} dataKey="count" nameKey="status" outerRadius={94} stroke={chartColorPreset.surface.background} />
      </PieChart>
    </ChartContainer>
  ),
}
