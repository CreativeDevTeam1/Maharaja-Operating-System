import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { Badge } from "./badge"

const meta: Meta<typeof Badge> = {
  title: "UI/Badge",
  component: Badge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: [
        "default",
        "secondary",
        "destructive",
        "warning",
        "success",
        "info",
        "outline",
        "ghost",
        "link",
      ],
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

export const Default: Story = { args: { children: "Active" } }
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
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="flex flex-wrap gap-2">
        <Badge variant="default">{t("Active", "نشط")}</Badge>
        <Badge variant="secondary">{t("Draft", "مسودة")}</Badge>
        <Badge variant="destructive">{t("Critical", "حرج")}</Badge>
        <Badge variant="warning">{t("Pending", "قيد الانتظار")}</Badge>
        <Badge variant="success">{t("Dispatched", "تم الصرف")}</Badge>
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
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="flex flex-col gap-3">
        <p className="font-mono text-xs text-muted-foreground">
          {t("Inventory request statuses", "حالات طلبات المخزون")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="warning">{t("Pending", "قيد الانتظار")}</Badge>
          <Badge variant="info">{t("Processing", "قيد التنفيذ")}</Badge>
          <Badge variant="success">{t("Dispatched", "تم الصرف")}</Badge>
          <Badge variant="destructive">{t("Critical", "حرج")}</Badge>
          <Badge variant="outline">{t("Cancelled", "ملغى")}</Badge>
        </div>
      </div>
    )
  },
}

export const AsChildLink: Story = {
  render: (_, context) => (
    <Badge asChild variant="link">
      <a href="#goods-receiving">
        {context.globals.direction === "rtl"
          ? "فتح استلام البضائع"
          : "Open goods receiving"}
      </a>
    </Badge>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const link = canvas.getByRole("link", { name: "Open goods receiving" })
    link.focus()
    await expect(link).toHaveFocus()
    await expect(link).toHaveAttribute("href", "#goods-receiving")
    await userEvent.keyboard("{Enter}")
  },
}
