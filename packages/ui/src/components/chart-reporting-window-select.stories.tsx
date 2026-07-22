import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, screen, userEvent, within } from "@storybook/test"

import { ChartReportingWindowSelect } from "./chart-reporting-window-select"

const options = [
  { value: "4", label: "Last 4 weeks" },
  { value: "8", label: "Last 8 weeks" },
  { value: "12", label: "Last 12 weeks" },
] as const

const meta = {
  title: "Charts/Reporting window",
  component: ChartReportingWindowSelect,
  tags: ["autodocs", "charts"],
  parameters: {
    docs: {
      description: {
        component:
          "The shared analytics-card reporting-window pattern. Place it in ChartCard's action slot; keep state local to the card unless the page explicitly declares a global filter.",
      },
    },
  },
} satisfies Meta<typeof ChartReportingWindowSelect>

export default meta
type Story = StoryObj<typeof meta>

function ControlledReportingWindow() {
  const [value, setValue] = React.useState("8")
  return (
    <ChartReportingWindowSelect
      value={value}
      onValueChange={setValue}
      options={options}
      ariaLabel="Order throughput reporting window"
    />
  )
}

export const Default: Story = {
  args: {
    value: "8",
    onValueChange: () => undefined,
    options,
    ariaLabel: "Reporting window",
  },
  render: () => <ControlledReportingWindow />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("combobox", { name: "Order throughput reporting window" })

    await userEvent.click(trigger)
    await userEvent.click(await screen.findByRole("option", { name: "Last 4 weeks" }))
    await expect(trigger).toHaveTextContent("Last 4 weeks")
  },
}

export const NarrowHeader: Story = {
  args: {
    value: "8",
    onValueChange: () => undefined,
    options,
    ariaLabel: "Reporting window",
  },
  render: () => (
    <div className="flex w-72 items-start justify-between gap-3 rounded-xl border bg-card p-3">
      <div className="min-w-0">
        <p className="font-medium">Cross-functional performance</p>
        <p className="text-xs text-muted-foreground">Actual compared with target.</p>
      </div>
      <ControlledReportingWindow />
    </div>
  ),
  parameters: { viewport: { defaultViewport: "mobile" } },
}
