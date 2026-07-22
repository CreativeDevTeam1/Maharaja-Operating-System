import type { Meta, StoryObj } from "@storybook/react"
import { Clock3, PackageSearch } from "lucide-react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, CardAction, DetailCard, DetailCardItem } from "./card"
import { Button } from "./button"

const meta: Meta<typeof Card> = {
  title: "UI/Card",
  component: Card,
  tags: ["autodocs"],
  argTypes: {
    size: { control: "select", options: ["default", "sm"] },
  },
  args: { size: "default" },
}

export default meta
type Story = StoryObj<typeof Card>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Card className="w-full max-w-">
        <CardHeader>
          <CardTitle>{t("Stock Summary", "ملخص المخزون")}</CardTitle>
          <CardDescription>{t("Current inventory levels across all branches.", "مستويات المخزون الحالية في جميع الفروع.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{t("240 active SKUs · 3 critical", "٢٤٠ منتجاً نشطاً · ٣ حرجة")}</p>
        </CardContent>
        <CardFooter className="border-t">
          <Button size="sm" variant="outline">{t("View Details", "عرض التفاصيل")}</Button>
        </CardFooter>
      </Card>
    )
  },
}

export const WithAction: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Card className="w-full max-w-">
        <CardHeader>
          <CardTitle>{t("Pending Approvals", "اعتمادات معلقة")}</CardTitle>
          <CardDescription>{t("Items awaiting GM sign-off.", "عناصر تنتظر اعتماد المدير العام.")}</CardDescription>
          <CardAction>
            <Button size="xs" variant="ghost">{t("See all", "عرض الكل")}</Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-sm">{t("5 adjustments · 2 consumption records", "٥ تسويات · ٢ سجلات استهلاك")}</p>
        </CardContent>
      </Card>
    )
  },
}

export const Small: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Card size="sm" className="w-full max-w-">
        <CardHeader>
          <CardTitle>{t("Branch A", "الفرع أ")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{t("Last dispatch: 2 hours ago", "آخر صرف: منذ ساعتين")}</p>
        </CardContent>
      </Card>
    )
  },
}

export const DetailSurface: Story = {
  parameters: {
    docs: {
      description: {
        story: "The canonical compact card treatment shared by notification drawers and contextual record-detail popovers.",
      },
    },
  },
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en

    return (
      <DetailCard className="w-full max-w-md overflow-hidden border-border">
        <div className="border-b border-border bg-muted/30 px-4 py-3 text-sm font-semibold">
          {t("Delivery context", "سياق التسليم")}
        </div>
        <dl className="space-y-3 p-4">
          <DetailCardItem icon={PackageSearch} label={t("Destination", "الوجهة")} value="Financial" />
          <DetailCardItem icon={Clock3} label={t("Failed at", "وقت الفشل")} value="2026-07-22 09:14" valueClassName="font-mono text-xs" />
        </dl>
      </DetailCard>
    )
  },
}
