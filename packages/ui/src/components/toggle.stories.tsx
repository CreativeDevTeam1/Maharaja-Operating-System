import type { Meta, StoryObj } from "@storybook/react"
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
}

export const Outline: Story = {
  args: { variant: "outline" },
  render: (args) => <Toggle {...args} aria-label="Bold"><BoldIcon /></Toggle>,
}

export const WithText: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex gap-2">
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
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Toggle size="sm" aria-label="Bold"><BoldIcon /></Toggle>
      <Toggle size="default" aria-label="Bold"><BoldIcon /></Toggle>
      <Toggle size="lg" aria-label="Bold"><BoldIcon /></Toggle>
    </div>
  ),
}
