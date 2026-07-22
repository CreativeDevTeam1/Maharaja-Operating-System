import type { Meta, StoryObj } from "@storybook/react"
import { Label, PolarAngleAxis, RadialBar, RadialBarChart } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, chartColorPreset, type ChartConfig } from "./chart"

const config = { health: { label: "Export health", color: chartColorPreset.semantic.success } } satisfies ChartConfig
const data = [{ name: "health", value: 96, fill: "var(--color-health)" }]

const meta = {
  title: "Charts/Radial",
  component: ChartContainer,
  tags: ["autodocs", "charts"],
  parameters: { docs: { description: { component: "Use a radial chart for one bounded progress measure with a meaningful maximum. Always show the numeric value; never compare many radial arcs when a bar is clearer." } } },
} satisfies Meta<typeof ChartContainer>
export default meta
type Story = StoryObj<typeof meta>

export const BoundedProgress: Story = {
  args: { config, children: null },
  render: () => (
    <ChartContainer config={config} className="h-72 w-full max-w-xl aspect-auto" aria-label="Finance export health at 96 percent">
      <RadialBarChart data={data} startAngle={90} endAngle={-270} innerRadius={76} outerRadius={112} accessibilityLayer>
        <PolarAngleAxis type="number" domain={[0, 100]} dataKey="value" tick={false} />
        <RadialBar dataKey="value" background={{ fill: chartColorPreset.surface.backgroundMuted }} cornerRadius={8} />
        <Label value="96%" position="center" className="fill-foreground text-2xl font-semibold" />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
      </RadialBarChart>
    </ChartContainer>
  ),
}
