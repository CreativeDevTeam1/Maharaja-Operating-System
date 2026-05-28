import type { Meta, StoryObj } from "@storybook/react"
import { Badge } from "./badge"

const meta: Meta<typeof Badge> = {
  title: "UI/Badge",
  component: Badge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "destructive", "warning", "success", "info", "outline", "ghost", "link"],
    },
    children: { control: "text" },
  },
  args: {
    children: "Badge",
    variant: "default",
  },
}

export default meta
type Story = StoryObj<typeof Badge>

export const Default: Story = {
  args: { children: "Active" },
}

export const Secondary: Story = {
  args: { variant: "secondary", children: "Draft" },
}

export const Destructive: Story = {
  args: { variant: "destructive", children: "Critical" },
}

export const Warning: Story = {
  args: { variant: "warning", children: "Pending" },
}

export const Success: Story = {
  args: { variant: "success", children: "Dispatched" },
}

export const Info: Story = {
  args: { variant: "info", children: "Processing" },
}

export const Outline: Story = {
  args: { variant: "outline", children: "Cancelled" },
}

export const Ghost: Story = {
  args: { variant: "ghost", children: "Archived" },
}

export const AllVariants: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-wrap gap-2">
        <Badge variant="default">{t("Active", "نشط")}</Badge>
        <Badge variant="secondary">{t("Draft", "مسودة")}</Badge>
        <Badge variant="destructive">{t("Critical", "حرج")}</Badge>
        <Badge variant="warning">{t("Pending", "قيد الانتظار")}</Badge>
        <Badge variant="success">{t("Dispatched", "مُصرَّف")}</Badge>
        <Badge variant="info">{t("Processing", "قيد التنفيذ")}</Badge>
        <Badge variant="outline">{t("Cancelled", "ملغى")}</Badge>
        <Badge variant="ghost">{t("Archived", "مؤرشف")}</Badge>
        <Badge variant="link">{t("Link", "رابط")}</Badge>
      </div>
    )
  },
}

export const StatusPalette: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3">
        <p className="text-xs text-muted-foreground font-mono">{t("Inventory / Order statuses", "حالات المخزون / الطلبات")}</p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="warning">{t("Pending", "قيد الانتظار")}</Badge>
          <Badge variant="info">{t("Processing", "قيد التنفيذ")}</Badge>
          <Badge variant="success">{t("Dispatched", "مُصرَّف")}</Badge>
          <Badge variant="destructive">{t("Critical", "حرج")}</Badge>
          <Badge variant="outline">{t("Cancelled", "ملغى")}</Badge>
        </div>
      </div>
    )
  },
}
