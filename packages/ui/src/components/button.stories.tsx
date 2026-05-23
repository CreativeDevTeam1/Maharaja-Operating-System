import type { Meta, StoryObj } from "@storybook/react"
import { Button } from "./button"

const meta: Meta<typeof Button> = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "outline", "secondary", "ghost", "destructive", "link"],
    },
    size: {
      control: "select",
      options: ["xs", "sm", "default", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"],
    },
    disabled: { control: "boolean" },
    children: { control: "text" },
  },
  args: {
    children: "Button",
    variant: "default",
    size: "default",
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof Button>

export const Default: Story = {
  args: { children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Outline: Story = {
  args: { variant: "outline", children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Secondary: Story = {
  args: { variant: "secondary", children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Ghost: Story = {
  args: { variant: "ghost", children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Destructive: Story = {
  args: { variant: "destructive", children: "حذف" },
  parameters: { ar: { children: "حذف" } },
}

export const Link: Story = {
  args: { variant: "link", children: "Button" },
  parameters: { ar: { children: "رابط" } },
}

export const Disabled: Story = {
  args: { disabled: true, children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <div className="flex items-center gap-3">
        <Button size="xs">{isRtl ? "صغير جداً" : "Extra Small"}</Button>
        <Button size="sm">{isRtl ? "صغير" : "Small"}</Button>
        <Button size="default">{isRtl ? "عادي" : "Default"}</Button>
        <Button size="lg">{isRtl ? "كبير" : "Large"}</Button>
      </div>
    )
  },
}

export const AllVariants: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-wrap gap-3">
        <Button variant="default">{t("Default", "افتراضي")}</Button>
        <Button variant="outline">{t("Outline", "محدد")}</Button>
        <Button variant="secondary">{t("Secondary", "ثانوي")}</Button>
        <Button variant="ghost">{t("Ghost", "شفاف")}</Button>
        <Button variant="destructive">{t("Destructive", "حذف")}</Button>
        <Button variant="link">{t("Link", "رابط")}</Button>
      </div>
    )
  },
}
