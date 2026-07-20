import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { Slider } from "./slider"

const meta: Meta<typeof Slider> = {
  title: "UI/Slider",
  component: Slider,
  tags: ["autodocs"],
  argTypes: {
    min: { control: "number" },
    max: { control: "number" },
    disabled: { control: "boolean" },
  },
  args: { min: 0, max: 100, disabled: false },
}

export default meta
type Story = StoryObj<typeof Slider>

export const Default: Story = {
  render: (args, context) => (
    <Slider
      {...args}
      defaultValue={[40]}
      aria-label={context.globals.direction === "rtl" ? "نسبة العائد" : "Yield percentage"}
      className="w-full max-w-"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const slider = canvas.getByRole("slider", { name: "Yield percentage" })
    slider.focus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(slider).toHaveAttribute("aria-valuenow", "41")
  },
}

export const Range: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <Slider
        defaultValue={[20, 80]}
        thumbLabels={
          isRtl
            ? ["الحد الأدنى لنسبة العائد", "الحد الأقصى لنسبة العائد"]
            : ["Minimum yield percentage", "Maximum yield percentage"]
        }
        className="w-full max-w-"
      />
    )
  },
}

export const Disabled: Story = {
  render: () => (
    <Slider defaultValue={[50]} disabled aria-label="Yield percentage" className="w-full max-w-" />
  ),
}

function ControlledSlider() {
  const [value, setValue] = React.useState([65])
  return (
    <div className="grid w-full max-w- gap-3">
      <Slider
        value={value}
        onValueChange={setValue}
        aria-label="Accepted yield percentage"
      />
      <output aria-live="polite">Accepted yield: {value[0]}%</output>
    </div>
  )
}

export const Controlled: Story = {
  render: () => <ControlledSlider />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const slider = canvas.getByRole("slider", { name: "Accepted yield percentage" })
    slider.focus()
    await userEvent.keyboard("{ArrowUp}")
    await expect(canvas.getByText("Accepted yield: 66%")).toBeVisible()
  },
}
