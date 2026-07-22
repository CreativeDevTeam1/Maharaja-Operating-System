import type { Meta, StoryObj } from "@storybook/react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, chartColorPreset, type ChartConfig } from "./chart"

const data = [
  { period: "W1", actual: 1210, plan: 1380 },
  { period: "W2", actual: 1280, plan: 1400 },
  { period: "W3", actual: 1420, plan: 1450 },
  { period: "W4", actual: 1630, plan: 1580 },
]

const config = {
  actual: { label: "Actual output", color: chartColorPreset.semantic.primary },
  plan: { label: "Production plan", color: chartColorPreset.semantic.neutral },
} satisfies ChartConfig

const meta = {
  title: "Charts/Bar",
  component: ChartContainer,
  tags: ["autodocs", "charts"],
  parameters: {
    docs: {
      description: {
        component: "Use bars for discrete comparisons, rankings, and actual-versus-plan analysis. Group only directly comparable units; use stacking for composition, not unrelated totals.",
      },
    },
  },
} satisfies Meta<typeof ChartContainer>

export default meta
type Story = StoryObj<typeof meta>

export const GroupedComparison: Story = {
  args: { config, children: null },
  render: (_, context) => (
    <ChartContainer config={config} className="h-72 w-full max-w-3xl aspect-auto" aria-label="Actual and planned production by week">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
        <XAxis dataKey="period" reversed={context.globals.direction === "rtl"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <YAxis orientation={context.globals.direction === "rtl" ? "right" : "left"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="actual" fill="var(--color-actual)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="plan" fill="var(--color-plan)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  ),
}

export const HorizontalRanking: Story = {
  args: { config, children: null },
  render: (_, context) => (
    <ChartContainer config={config} className="h-72 w-full max-w-3xl aspect-auto" aria-label="Production output ranked by week">
      <BarChart data={data} layout="vertical" accessibilityLayer>
        <CartesianGrid horizontal={false} stroke={chartColorPreset.surface.grid} />
        <XAxis type="number" reversed={context.globals.direction === "rtl"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <YAxis dataKey="period" type="category" orientation={context.globals.direction === "rtl" ? "right" : "left"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        <Bar dataKey="actual" fill="var(--color-actual)" radius={4} />
      </BarChart>
    </ChartContainer>
  ),
}

export const StackedComposition: Story = {
  args: { config, children: null },
  render: (_, context) => (
    <ChartContainer config={config} className="h-72 w-full max-w-3xl aspect-auto" aria-label="Stacked output and remaining plan by week">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
        <XAxis dataKey="period" reversed={context.globals.direction === "rtl"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <YAxis orientation={context.globals.direction === "rtl" ? "right" : "left"} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="actual" stackId="total" fill="var(--color-actual)" />
        <Bar dataKey="plan" stackId="total" fill="var(--color-plan)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  ),
}
