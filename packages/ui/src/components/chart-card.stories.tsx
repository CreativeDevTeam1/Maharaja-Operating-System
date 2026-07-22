import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import { Button } from "./button"
import { ChartContainer, ChartTooltip, ChartTooltipContent, chartColorPreset, type ChartConfig } from "./chart"
import { ChartCard } from "./chart-card"

const config = { value: { label: "Orders", color: chartColorPreset.semantic.primary } } satisfies ChartConfig
const data = [{ period: "W1", value: 42 }, { period: "W2", value: 56 }, { period: "W3", value: 68 }]

const meta = {
  title: "Charts/Platform states",
  component: ChartCard,
  tags: ["autodocs", "charts"],
  parameters: {
    docs: {
      description: {
        component: "ChartCard is the shared responsive shell for analytics. It standardizes title hierarchy, optional headline values, guidance, and loading, empty, and recoverable error states.",
      },
    },
  },
} satisfies Meta<typeof ChartCard>
export default meta
type Story = StoryObj<typeof meta>

export const Ready: Story = {
  args: {
    title: "Order throughput",
    description: "Completed orders by week.",
    value: "68",
    detail: "this week",
    footer: "Use the trend to validate fulfillment capacity.",
    children: (
      <ChartContainer config={config} className="h-64 w-full aspect-auto" aria-label="Orders completed by week">
        <BarChart data={data} accessibilityLayer>
          <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
          <XAxis dataKey="period" tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
    ),
  },
}

export const Loading: Story = {
  args: {
    title: "Order throughput",
    description: "Completed orders by week.",
    state: "loading",
    stateTitle: "Loading order throughput",
  },
}

export const Empty: Story = {
  args: {
    title: "Order throughput",
    description: "Completed orders by week.",
    state: "empty",
    stateTitle: "No order data",
    stateDescription: "Change the reporting window or check the source connection.",
  },
}

export const ErrorWithRetry: Story = {
  args: {
    title: "Order throughput",
    description: "Completed orders by week.",
    state: "error",
    stateTitle: "Order data unavailable",
    stateDescription: "The analytics service did not respond.",
    retryLabel: "Try again",
    onRetry: () => undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const retry = canvas.getByRole("button", { name: "Try again" })
    await userEvent.tab()
    await expect(retry).toHaveFocus()
  },
}

export const ResponsiveLongContent: Story = {
  args: {
    title: "Requests awaiting inventory reconciliation and executive review",
    description: "A deliberately long heading validates wrapping in narrow LTR and RTL viewports without truncating the decision context.",
    action: <Button size="sm" variant="outline">Inspect</Button>,
    state: "empty",
    stateTitle: "No matching data",
    stateDescription: "The selected window contains no completed reporting periods.",
  },
  parameters: { viewport: { defaultViewport: "mobile" } },
}
