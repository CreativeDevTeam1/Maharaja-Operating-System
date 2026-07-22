import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"

import { DatePicker } from "./date-picker"

const meta: Meta<typeof DatePicker> = {
  title: "UI/DatePicker",
  component: DatePicker,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
}

export default meta
type Story = StoryObj<typeof DatePicker>

function InteractiveDatePicker({ isRtl }: { isRtl: boolean }) {
  const [value, setValue] = React.useState("")
  const label = isRtl ? "تاريخ التعيين" : "Hire date"

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="w-72 space-y-1.5">
      <label id="date-picker-story-label" className="text-sm font-medium">{label}</label>
      <DatePicker
        value={value}
        onChange={setValue}
        placeholder={isRtl ? "اختر التاريخ" : "Select date"}
        calendarLabel={isRtl ? "اختر تاريخ التعيين" : "Choose hire date"}
        aria-labelledby="date-picker-story-label"
        dir={isRtl ? "rtl" : "ltr"}
      />
    </div>
  )
}

export const Interactive: Story = {
  render: (_, context) => <InteractiveDatePicker isRtl={context.globals.direction === "rtl"} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const label = document.documentElement.dir === "rtl" ? "تاريخ التعيين" : "Hire date"
    await userEvent.click(canvas.getByRole("button", { name: label }))
    await expect(document.querySelector('[data-slot="calendar"]')).not.toBeNull()
  },
}
