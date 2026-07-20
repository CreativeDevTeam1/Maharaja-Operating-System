import type { Meta, StoryObj } from "@storybook/react"
import { expect, fn, userEvent, within } from "@storybook/test"
import { ItemRow } from "./item-row"
import { Badge } from "./badge"
import { PackageIcon, AlertTriangleIcon, CheckCircleIcon } from "lucide-react"

const meta: Meta<typeof ItemRow> = {
  title: "UI/ItemRow",
  component: ItemRow,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ItemRow>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="w-full max-w- rounded-lg border">
        <ItemRow
          icon={PackageIcon}
          label={t("Chicken Breast", "صدور دجاج")}
          meta={t("SKU-001 · Expires 2026-08-15", "SKU-001 · ينتهي في 2026-08-15")}
          right={<Badge variant="outline">25 kg</Badge>}
        />
      </div>
    )
  },
}

export const AllTones: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="w-full max-w- rounded-lg border">
        <ItemRow
          icon={CheckCircleIcon}
          tone="success"
          label={t("Stock replenished", "تم تجديد المخزون")}
          meta={t("Today at 09:30", "اليوم الساعة 09:30")}
        />
        <ItemRow
          icon={AlertTriangleIcon}
          tone="warning"
          label={t("Low stock warning", "تحذير مخزون منخفض")}
          meta={t("Lamb chops — 3 kg left", "ضلوع لحم ضأن — متبقي 3 كجم")}
        />
        <ItemRow
          icon={AlertTriangleIcon}
          tone="danger"
          label={t("Batch expiring soon", "دفعة على وشك الانتهاء")}
          meta={t("Batch #B-2026-001", "الدفعة #B-2026-001")}
        />
        <ItemRow
          icon={PackageIcon}
          tone="default"
          label={t("Goods received", "تم استلام البضائع")}
          meta="GR-2026-045"
        />
      </div>
    )
  },
}

export const Clickable: Story = {
  args: {
    onClick: fn(),
  },
  render: (args, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="w-full max-w- rounded-lg border">
        <ItemRow
          icon={PackageIcon}
          label={t("Beef Tenderloin", "لحم بقري")}
          meta={t("Open stock details", "فتح تفاصيل المخزون")}
          onClick={args.onClick}
        />
      </div>
    )
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const row = canvas.getByRole("button", { name: /beef tenderloin/i })
    row.focus()
    await userEvent.keyboard("{Enter}")
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    await userEvent.keyboard(" ")
    await expect(args.onClick).toHaveBeenCalledTimes(2)
  },
}

export const Disabled: Story = {
  args: {
    onClick: fn(),
  },
  render: (args) => (
    <div className="w-full max-w- rounded-lg border">
      <ItemRow
        icon={PackageIcon}
        label="Unavailable stock record"
        meta="This action is currently unavailable"
        onClick={args.onClick}
        disabled
      />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const row = canvas.getByRole("button", { name: /unavailable stock record/i })
    await expect(row).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(row)
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

export const LongArabicContent: Story = {
  globals: { direction: "rtl" },
  parameters: {
    viewport: { defaultViewport: "mobile" },
  },
  render: () => (
    <div className="w-full max-w-sm rounded-lg border" dir="rtl">
      <ItemRow
        icon={PackageIcon}
        label="طلب تحويل مخزون مكونات الإنتاج إلى مخزون المطبخ"
        meta="يجب مراجعة الكمية ووحدة القياس قبل اعتماد طلب التحويل"
        right={<Badge variant="warning">قيد المراجعة</Badge>}
        wrapText
      />
    </div>
  ),
}
