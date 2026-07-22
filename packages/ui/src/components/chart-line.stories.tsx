import type { Meta, StoryObj } from "@storybook/react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, chartColorPreset, type ChartConfig } from "./chart"

const data = [
  { period: "W1", completed: 142, delayed: 24 },
  { period: "W2", completed: 166, delayed: 18 },
  { period: "W3", completed: 194, delayed: 13 },
  { period: "W4", completed: 218, delayed: 8 },
]
const config = {
  completed: { label: "Completed", color: chartColorPreset.semantic.success },
  delayed: { label: "Delayed", color: chartColorPreset.semantic.destructive },
} satisfies ChartConfig

const meta = {
  title: "Charts/Line",
  component: ChartContainer,
  tags: ["autodocs", "charts"],
  parameters: { docs: { description: { component: "Use lines for change over an ordered interval and for rate comparisons. Do not use a smoothed curve when it could imply unobserved intermediate values." } } },
} satisfies Meta<typeof ChartContainer>
export default meta
type Story = StoryObj<typeof meta>

export const MultipleSeries: Story = {
  args: { config, children: null },
  render: (_, context) => (
    <ChartContainer config={config} className="h-72 w-full max-w-3xl aspect-auto" aria-label="Completed and delayed orders by week">
      <LineChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
        <XAxis dataKey="period" reversed={context.globals.direction === "rtl"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <YAxis orientation={context.globals.direction === "rtl" ? "right" : "left"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Line type="linear" dataKey="completed" stroke="var(--color-completed)" strokeWidth={2} dot={{ r: 3, fill: chartColorPreset.semantic.success, stroke: chartColorPreset.surface.background }} />
        <Line type="linear" dataKey="delayed" stroke="var(--color-delayed)" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3, fill: chartColorPreset.semantic.destructive, stroke: chartColorPreset.surface.background }} />
      </LineChart>
    </ChartContainer>
  ),
}

export const StepLine: Story = {
  args: { config, children: null },
  render: (_, context) => (
    <ChartContainer config={config} className="h-72 w-full max-w-3xl aspect-auto" aria-label="Completed orders as a weekly step line">
      <LineChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
        <XAxis dataKey="period" reversed={context.globals.direction === "rtl"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <YAxis orientation={context.globals.direction === "rtl" ? "right" : "left"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent hideIndicator />} />
        <Line type="stepAfter" dataKey="completed" stroke="var(--color-completed)" strokeWidth={2} />
      </LineChart>
    </ChartContainer>
  ),
}
