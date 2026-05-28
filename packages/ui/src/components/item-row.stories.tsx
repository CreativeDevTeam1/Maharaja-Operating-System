import type { Meta, StoryObj } from "@storybook/react"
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
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-80 rounded-lg border">
        <ItemRow
          icon={PackageIcon}
          label={t("Chicken Breast", "صدر دجاج")}
          meta={t("SKU-001 · Expires 2024-08-15", "رمز-001 · ينتهي 2024-08-15")}
          right={<Badge variant="outline">25 kg</Badge>}
        />
      </div>
    )
  },
}

export const AllTones: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-96 rounded-lg border">
        <ItemRow icon={CheckCircleIcon} tone="success" label={t("Stock replenished", "تم تجديد المخزون")} meta={t("Today at 09:30", "اليوم الساعة 09:30")} />
        <ItemRow icon={AlertTriangleIcon} tone="warning" label={t("Low stock warning", "تحذير مخزون منخفض")} meta={t("Lamb Chops — 3 kg left", "ضلوع لحم ضأن — 3 كجم متبقي")} />
        <ItemRow icon={AlertTriangleIcon} tone="danger" label={t("Batch expiring soon", "دفعة على وشك الانتهاء")} meta={t("Batch #B-2024-001", "الدفعة #B-2024-001")} />
        <ItemRow icon={PackageIcon} tone="default" label={t("Goods received", "تم استلام البضائع")} meta={t("GR-2024-045", "إيصال-2024-045")} />
      </div>
    )
  },
}

export const Clickable: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-80 rounded-lg border">
        <ItemRow
          icon={PackageIcon}
          label={t("Beef Tenderloin", "لحم بقري")}
          meta={t("Click to view details", "انقر لعرض التفاصيل")}
          onClick={() => {}}
        />
      </div>
    )
  },
}
