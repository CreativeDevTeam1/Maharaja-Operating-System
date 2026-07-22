import type { Meta, StoryObj } from "@storybook/react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, chartColorPreset, type ChartConfig } from "./chart"

const data = [
  { period: "W1", approval: 76, fulfillment: 84 },
  { period: "W2", approval: 81, fulfillment: 89 },
  { period: "W3", approval: 87, fulfillment: 93 },
  { period: "W4", approval: 91, fulfillment: 95 },
]
const config = {
  approval: { label: "Approval SLA", color: chartColorPreset.semantic.primary },
  fulfillment: { label: "Kitchen fulfillment", color: chartColorPreset.semantic.info },
} satisfies ChartConfig

const meta = {
  title: "Charts/Area",
  component: ChartContainer,
  tags: ["autodocs", "charts"],
  parameters: { docs: { description: { component: "Use an area chart for continuous change when magnitude and direction both matter. Limit overlapping series and keep opacity low enough to preserve the grid and comparison." } } },
} satisfies Meta<typeof ChartContainer>
export default meta
type Story = StoryObj<typeof meta>

function Axes({ rtl }: { rtl: boolean }) {
  return <><CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} /><XAxis dataKey="period" reversed={rtl} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} /><YAxis domain={[60, 100]} orientation={rtl ? "right" : "left"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} /></>
}

export const Trend: Story = {
  args: { config, children: null },
  render: (_, context) => (
    <ChartContainer config={config} className="h-72 w-full max-w-3xl aspect-auto" aria-label="Approval and kitchen fulfillment trend">
      <AreaChart data={data} accessibilityLayer>
        <Axes rtl={context.globals.direction === "rtl"} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Area type="monotone" dataKey="approval" stroke="var(--color-approval)" fill="var(--color-approval)" fillOpacity={0.12} strokeWidth={2} />
        <Area type="monotone" dataKey="fulfillment" stroke="var(--color-fulfillment)" fill="var(--color-fulfillment)" fillOpacity={0.12} strokeWidth={2} />
      </AreaChart>
    </ChartContainer>
  ),
}

export const Stacked: Story = {
  args: { config, children: null },
  render: (_, context) => (
    <ChartContainer config={config} className="h-72 w-full max-w-3xl aspect-auto" aria-label="Stacked approval and fulfillment trend">
      <AreaChart data={data} accessibilityLayer>
        <Axes rtl={context.globals.direction === "rtl"} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Area type="monotone" dataKey="approval" stackId="performance" stroke="var(--color-approval)" fill="var(--color-approval)" fillOpacity={0.4} />
        <Area type="monotone" dataKey="fulfillment" stackId="performance" stroke="var(--color-fulfillment)" fill="var(--color-fulfillment)" fillOpacity={0.4} />
      </AreaChart>
    </ChartContainer>
  ),
}
