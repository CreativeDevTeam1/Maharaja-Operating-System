import type { Meta, StoryObj } from "@storybook/react"
import { EmptyState } from "./empty-state"
import { Button } from "./button"
import { PackageIcon, SearchIcon } from "lucide-react"

const meta: Meta<typeof EmptyState> = {
  title: "UI/EmptyState",
  component: EmptyState,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof EmptyState>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <EmptyState
        title={t("Nothing here yet", "لا يوجد شيء هنا بعد")}
        description={t("No records have been created.", "لم يتم إنشاء أي سجلات.")}
      />
    )
  },
}

export const WithCustomIcon: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <EmptyState
        icon={PackageIcon}
        title={t("No inventory items", "لا توجد أصناف مخزون")}
        description={t("Add your first item to start tracking stock.", "أضف صنفك الأول لبدء تتبع المخزون.")}
        action={<Button size="sm">{t("Add item", "إضافة صنف")}</Button>}
      />
    )
  },
}

export const SearchEmpty: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <EmptyState
        icon={SearchIcon}
        title={t("No results found", "لا توجد نتائج")}
        description={t("Try adjusting your search or filters.", "حاول تعديل البحث أو الفلاتر.")}
      />
    )
  },
}
