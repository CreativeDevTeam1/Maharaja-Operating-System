import type { Meta, StoryObj } from "@storybook/react"
import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, chartColorPreset, type ChartConfig } from "./chart"

const data = [
  { area: "Approvals", actual: 91, target: 95 },
  { area: "Kitchen", actual: 95, target: 97 },
  { area: "Delivery", actual: 93, target: 96 },
  { area: "Finance", actual: 99, target: 99 },
  { area: "Inventory", actual: 94, target: 96 },
]
const config = {
  actual: { label: "Actual", color: chartColorPreset.semantic.primary },
  target: { label: "Target", color: chartColorPreset.semantic.neutral },
} satisfies ChartConfig

const meta = {
  title: "Charts/Radar",
  component: ChartContainer,
  tags: ["autodocs", "charts"],
  parameters: { docs: { description: { component: "Use radar charts for a compact profile across comparable dimensions with the same scale. Do not use them for unrelated units or precise ranking." } } },
} satisfies Meta<typeof ChartContainer>
export default meta
type Story = StoryObj<typeof meta>

export const ActualVsTarget: Story = {
  args: { config, children: null },
  render: () => (
    <ChartContainer config={config} className="h-80 w-full max-w-2xl aspect-auto" aria-label="Actual and target performance by operating area">
      <RadarChart data={data} accessibilityLayer outerRadius="70%">
        <PolarGrid stroke={chartColorPreset.surface.grid} />
        <PolarAngleAxis dataKey="area" tick={{ fill: chartColorPreset.surface.axis }} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Radar dataKey="target" stroke="var(--color-target)" fill="var(--color-target)" fillOpacity={0.08} strokeDasharray="4 4" />
        <Radar dataKey="actual" stroke="var(--color-actual)" fill="var(--color-actual)" fillOpacity={0.24} strokeWidth={2} />
      </RadarChart>
    </ChartContainer>
  ),
}
