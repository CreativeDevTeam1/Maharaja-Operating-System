import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { Toggle } from "./toggle"
import { BoldIcon, ItalicIcon, UnderlineIcon } from "lucide-react"

const meta: Meta<typeof Toggle> = {
  title: "UI/Toggle",
  component: Toggle,
  tags: ["autodocs"],
  argTypes: {
    variant: { control: "select", options: ["default", "outline"] },
    size: { control: "select", options: ["sm", "default", "lg"] },
    disabled: { control: "boolean" },
  },
  args: {
    variant: "default",
    size: "default",
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof Toggle>

export const Default: Story = {
  render: (args) => <Toggle {...args} aria-label="Bold"><BoldIcon /></Toggle>,
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole("button", { name: "Bold" })
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    toggle.focus()
    await userEvent.keyboard(" ")
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
  },
}

export const Outline: Story = {
  args: { variant: "outline" },
  render: (args) => <Toggle {...args} aria-label="Bold"><BoldIcon /></Toggle>,
}

function ControlledToggle() {
  const [pressed, setPressed] = React.useState(false)
  return (
    <div className="grid justify-items-start gap-2">
      <Toggle pressed={pressed} onPressedChange={setPressed} aria-label="Show inactive SKUs">
        Show inactive SKUs
      </Toggle>
      <output aria-live="polite">{pressed ? "Inactive SKUs visible" : "Inactive SKUs hidden"}</output>
    </div>
  )
}

export const Controlled: Story = {
  render: () => <ControlledToggle />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole("button", { name: "Show inactive SKUs" }))
    await expect(canvas.getByText("Inactive SKUs visible")).toBeVisible()
  },
}

export const WithText: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="flex flex-wrap gap-2">
        <Toggle><BoldIcon />{t("Bold", "عريض")}</Toggle>
        <Toggle><ItalicIcon />{t("Italic", "مائل")}</Toggle>
        <Toggle><UnderlineIcon />{t("Underline", "تسطير")}</Toggle>
      </div>
    )
  },
}

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => <Toggle {...args} aria-label="Bold"><BoldIcon /></Toggle>,
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole("button", { name: "Bold" })
    await expect(toggle).toBeDisabled()
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Toggle size="sm" aria-label="Small toggle"><BoldIcon /></Toggle>
      <Toggle size="default" aria-label="Default toggle"><BoldIcon /></Toggle>
      <Toggle size="lg" aria-label="Large toggle"><BoldIcon /></Toggle>
    </div>
  ),
}
