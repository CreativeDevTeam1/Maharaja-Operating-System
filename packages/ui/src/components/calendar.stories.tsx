import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { format } from "date-fns"
import { Calendar } from "./calendar"

const meta = {
  title: "UI/Calendar",
  component: Calendar,
  tags: ["autodocs"],
  args: {
    mode: "single",
    defaultMonth: new Date(2026, 6, 1),
  },
} satisfies Meta<typeof Calendar>

export default meta
type Story = StoryObj<typeof meta>

function ControlledReceiptDate() {
  const [selected, setSelected] = React.useState<Date | undefined>(
    new Date(2026, 6, 19),
  )
  return (
    <div className="grid gap-3">
      <Calendar
        mode="single"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 6, 1)}
        aria-label="Goods receipt date"
      />
      <output aria-live="polite">
        Selected receipt date: {selected ? format(selected, "yyyy-MM-dd") : "None"}
      </output>
    </div>
  )
}

export const GoodsReceiptDate: Story = {
  render: () => <ControlledReceiptDate />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const dayButton = canvas
      .getAllByRole("button")
      .find((button) => button.getAttribute("data-day") === "7/20/2026")
    await expect(dayButton).toBeDefined()
    await userEvent.click(dayButton!)
    await expect(canvas.getByText("Selected receipt date: 2026-07-20")).toBeVisible()
  },
}

export const ExpiryDateRTL: Story = {
  globals: { direction: "rtl" },
  args: {
    selected: new Date(2026, 7, 30),
    defaultMonth: new Date(2026, 7, 1),
    "aria-label": "تاريخ انتهاء الصلاحية",
  },
}

export const DisabledDates: Story = {
  args: {
    selected: new Date(2026, 6, 19),
    disabled: { before: new Date(2026, 6, 19) },
    "aria-label": "Production order date",
  },
}
