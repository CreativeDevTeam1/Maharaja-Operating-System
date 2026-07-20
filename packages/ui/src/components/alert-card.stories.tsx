import type { Meta, StoryObj } from "@storybook/react"
import { AlertCard } from "./alert-card"
import { ItemRow } from "./item-row"
import { AlertTriangleIcon, PackageIcon, ClockIcon } from "lucide-react"

const meta: Meta<typeof AlertCard> = {
  title: "UI/AlertCard",
  component: AlertCard,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof AlertCard>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-full max-w-">
        <AlertCard
          icon={AlertTriangleIcon}
          title={t("Low Stock Alerts", "تنبيهات المخزون المنخفض")}
          count={3}
          tone="warning"
          actionLabel={t("View all", "عرض الكل")}
        >
          <ItemRow icon={PackageIcon} tone="warning" label={t("Chicken Breast", "صدر دجاج")} meta={t("2 kg remaining", "2 كجم متبقي")} />
          <ItemRow icon={PackageIcon} tone="warning" label={t("Lamb Chops", "ضلوع لحم ضأن")} meta={t("0.5 kg remaining", "0.5 كجم متبقي")} />
          <ItemRow icon={PackageIcon} tone="warning" label={t("Olive Oil", "زيت زيتون")} meta={t("1 ltr remaining", "1 لتر متبقي")} />
        </AlertCard>
      </div>
    )
  },
}

export const Expiring: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-full max-w-">
        <AlertCard
          icon={ClockIcon}
          title={t("Expiring Soon", "تنتهي قريبًا")}
          count={2}
          tone="danger"
          actionLabel={t("Review batches", "مراجعة الدفعات")}
          actionHref="#"
        >
          <ItemRow icon={ClockIcon} tone="danger" label={t("Batch #B-2024-001", "الدفعة #B-2024-001")} meta={t("Expires in 2 days", "تنتهي خلال يومين")} />
          <ItemRow icon={ClockIcon} tone="danger" label={t("Batch #B-2024-003", "الدفعة #B-2024-003")} meta={t("Expires tomorrow", "تنتهي غداً")} />
        </AlertCard>
      </div>
    )
  },
}

export const AllTones: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="grid w-full max-w-[580px] grid-cols-1 gap-4 sm:grid-cols-2">
        <AlertCard icon={AlertTriangleIcon} title={t("Warning", "تحذير")} tone="warning">
          <ItemRow label={t("Low stock item", "صنف منخفض المخزون")} />
        </AlertCard>
        <AlertCard icon={AlertTriangleIcon} title={t("Danger", "خطر")} tone="danger">
          <ItemRow label={t("Critical alert", "تنبيه حرج")} />
        </AlertCard>
        <AlertCard icon={PackageIcon} title={t("Default", "افتراضي")} tone="default">
          <ItemRow label={t("Pending dispatch", "إرسالية معلقة")} />
        </AlertCard>
        <AlertCard icon={PackageIcon} title={t("Success", "ناجح")} tone="success">
          <ItemRow label={t("Stock replenished", "تم تجديد المخزون")} />
        </AlertCard>
      </div>
    )
  },
}
