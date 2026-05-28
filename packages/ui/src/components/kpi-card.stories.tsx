import type { Meta, StoryObj } from "@storybook/react"
import { KpiCard } from "./kpi-card"
import { PackageIcon, TruckIcon, AlertTriangleIcon, DollarSignIcon } from "lucide-react"

const meta: Meta<typeof KpiCard> = {
  title: "UI/KpiCard",
  component: KpiCard,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof KpiCard>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-52">
        <KpiCard
          icon={PackageIcon}
          label={t("Total Stock Value", "إجمالي قيمة المخزون")}
          value="SAR 84,200"
          sub={t("Across 6 categories", "عبر 6 فئات")}
        />
      </div>
    )
  },
}

export const WithDelta: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-52">
        <KpiCard
          icon={TruckIcon}
          label={t("Dispatches Today", "الإرساليات اليوم")}
          value="14"
          delta={{ value: "+3", up: true }}
          sub={t("vs. yesterday", "مقارنة بالأمس")}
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
      <div className="grid grid-cols-2 gap-4 w-[440px]">
        <KpiCard icon={PackageIcon} tone="default" label={t("Default", "افتراضي")} value="120" />
        <KpiCard icon={TruckIcon} tone="danger" label={t("Danger", "خطر")} value="45" />
        <KpiCard icon={AlertTriangleIcon} tone="warning" label={t("Warning", "تحذير")} value="7" />
        <KpiCard icon={DollarSignIcon} tone="success" label={t("Success", "ناجح")} value="SAR 9,800" />
      </div>
    )
  },
}
