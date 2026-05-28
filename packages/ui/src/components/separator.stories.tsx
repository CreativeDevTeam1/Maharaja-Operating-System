import type { Meta, StoryObj } from "@storybook/react"
import { Separator } from "./separator"

const meta: Meta<typeof Separator> = {
  title: "UI/Separator",
  component: Separator,
  tags: ["autodocs"],
  argTypes: {
    orientation: {
      control: "select",
      options: ["horizontal", "vertical"],
    },
  },
  args: {
    orientation: "horizontal",
  },
}

export default meta
type Story = StoryObj<typeof Separator>

export const Horizontal: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3 w-64">
        <p className="text-sm">{t("Section A", "القسم أ")}</p>
        <Separator />
        <p className="text-sm">{t("Section B", "القسم ب")}</p>
      </div>
    )
  },
}

export const Vertical: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex items-center gap-3 h-8">
        <span className="text-sm">{t("Dashboard", "لوحة التحكم")}</span>
        <Separator orientation="vertical" />
        <span className="text-sm">{t("Inventory", "المخزون")}</span>
        <Separator orientation="vertical" />
        <span className="text-sm">{t("Finance", "المالية")}</span>
      </div>
    )
  },
}
