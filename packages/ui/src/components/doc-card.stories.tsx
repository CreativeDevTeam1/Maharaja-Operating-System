import type { Meta, StoryObj } from "@storybook/react"
import { DocCard } from "./doc-card"
import { ItemRow } from "./item-row"
import { PackageIcon, FileTextIcon } from "lucide-react"

const meta: Meta<typeof DocCard> = {
  title: "UI/DocCard",
  component: DocCard,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof DocCard>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-72">
        <DocCard
          icon={PackageIcon}
          title={t("Recent Receipts", "الإيصالات الأخيرة")}
          description={t("Latest goods receipts from suppliers", "آخر إيصالات البضائع من الموردين")}
          actionLabel={t("View all receipts", "عرض جميع الإيصالات")}
        >
          <ItemRow label={t("GR-2024-045", "إيصال-2024-045")} meta={t("Today · 12 items", "اليوم · 12 صنف")} />
          <ItemRow label={t("GR-2024-044", "إيصال-2024-044")} meta={t("Yesterday · 8 items", "أمس · 8 أصناف")} />
        </DocCard>
      </div>
    )
  },
}

export const WithLink: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="w-72">
        <DocCard
          icon={FileTextIcon}
          title={t("Documents", "المستندات")}
          description={t("Finance and approval documents", "مستندات المالية والموافقات")}
          actionLabel={t("Open documents", "فتح المستندات")}
          actionHref="#"
        >
          <ItemRow label={t("Invoice INV-2024-101", "فاتورة INV-2024-101")} meta={t("Pending approval", "في انتظار الموافقة")} />
          <ItemRow label={t("PO-2024-055", "أمر شراء-2024-055")} meta={t("Approved", "تمت الموافقة")} />
        </DocCard>
      </div>
    )
  },
}
