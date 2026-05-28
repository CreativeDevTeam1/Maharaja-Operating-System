import type { Meta, StoryObj } from "@storybook/react"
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
  render: (args) => <Slider {...args} defaultValue={[40]} aria-label="Volume" className="w-72" />,
}

export const Range: Story = {
  render: () => <Slider defaultValue={[20, 80]} aria-label="Range" className="w-72" />,
}

export const Disabled: Story = {
  render: () => <Slider defaultValue={[50]} disabled aria-label="Volume" className="w-72" />,
}
