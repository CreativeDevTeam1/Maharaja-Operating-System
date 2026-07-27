import type { Meta, StoryObj } from "@storybook/react"
import { Clock3, PackageSearch } from "lucide-react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, CardHeaderFilters, CardHeaderLayout, DetailCard, DetailCardItem } from "./card"
import { Button } from "./button"
import { DetailsDialogGrid, DetailsDialogItem, ViewDetailsDialog } from "./details-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select"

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
          <ViewDetailsDialog
            trigger={<Button size="sm" variant="outline">{t("View Details", "عرض التفاصيل")}</Button>}
            title={t("Stock details", "تفاصيل المخزون")}
            description="STOCK-SUMMARY"
            closeLabel={t("Close details", "إغلاق التفاصيل")}
            dir={isRtl ? "rtl" : "ltr"}
          >
            <DetailsDialogGrid>
              <DetailsDialogItem label={t("Active SKUs", "الأصناف النشطة")} value="240" />
              <DetailsDialogItem label={t("Critical", "حرج")} value="3" />
            </DetailsDialogGrid>
          </ViewDetailsDialog>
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
        <CardHeaderLayout
          title={t("Pending Approvals", "اعتمادات معلقة")}
          description={t("Items awaiting GM sign-off.", "عناصر تنتظر اعتماد المدير العام.")}
          controls={
            <Button size="xs" variant="ghost">{t("See all", "عرض الكل")}</Button>
          }
        />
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

export const WithHeaderFilters: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en

    return (
      <Card className="w-full">
        <CardHeaderLayout
          title={t("Current Stock", "المخزون الحالي")}
          description={t("Inventory available by location and status.", "المخزون المتاح حسب الموقع والحالة.")}
          controlsLabel={t("Stock filters", "عوامل تصفية المخزون")}
          controls={
            <CardHeaderFilters aria-label={t("Stock filters", "عوامل تصفية المخزون")}>
              <Select defaultValue="all-locations">
                <SelectTrigger className="bg-background" aria-label={t("Location", "الموقع")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all-locations">{t("All locations", "جميع المواقع")}</SelectItem>
                  <SelectItem value="main-kitchen">{t("Main Kitchen", "المطبخ الرئيسي")}</SelectItem>
                </SelectContent>
              </Select>
              <Select defaultValue="all-statuses">
                <SelectTrigger className="bg-background" aria-label={t("Status", "الحالة")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all-statuses">{t("All statuses", "جميع الحالات")}</SelectItem>
                  <SelectItem value="low-stock">{t("Low Stock", "مخزون منخفض")}</SelectItem>
                </SelectContent>
              </Select>
            </CardHeaderFilters>
          }
        />
        <CardContent>{t("Table content", "محتوى الجدول")}</CardContent>
      </Card>
    )
  },
}

export const ResponsiveInteractiveHeader: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const copy = isRtl
      ? {
          title: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0627\u062a",
          description: "\u0631\u0627\u062c\u0639 \u0627\u0644\u0637\u0644\u0628\u0627\u062a \u062d\u0633\u0628 \u0627\u0644\u0641\u062a\u0631\u0629 \u0648\u0627\u0644\u062d\u0627\u0644\u0629.",
          filters: "\u0639\u0648\u0627\u0645\u0644 \u062a\u0635\u0641\u064a\u0629 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0627\u062a",
          period: "\u0627\u0644\u0641\u062a\u0631\u0629",
          status: "\u0627\u0644\u062d\u0627\u0644\u0629",
          export: "\u062a\u0635\u062f\u064a\u0631",
        }
      : {
          title: "Approval queue",
          description: "Review requests by reporting period and status.",
          filters: "Approval filters",
          period: "Period",
          status: "Status",
          export: "Export",
        }

    return (
      <Card className="w-full">
        <CardHeaderLayout
          title={copy.title}
          description={copy.description}
          leading={<PackageSearch aria-hidden="true" className="size-4 text-muted-foreground" />}
          controlsLabel={copy.filters}
          controls={
            <CardHeaderFilters columns={3} aria-label={copy.filters}>
              <Select defaultValue="month">
                <SelectTrigger aria-label={copy.period}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">7 days</SelectItem>
                  <SelectItem value="month">30 days</SelectItem>
                </SelectContent>
              </Select>
              <Select defaultValue="pending">
                <SelectTrigger aria-label={copy.status}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm">{copy.export}</Button>
            </CardHeaderFilters>
          }
        />
        <CardContent>Responsive card content</CardContent>
      </Card>
    )
  },
}

export const LongInteractiveHeader: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en

    return (
      <Card className="w-full">
        <CardHeaderLayout
          title={t(
            "Factory operations and inventory reconciliation performance across all active production locations",
            "أداء عمليات المصنع وتسوية المخزون عبر جميع مواقع الإنتاج النشطة",
          )}
          description={t(
            "A deliberately long heading verifies that copy wraps without displacing edge-anchored controls.",
            "يتحقق هذا العنوان الطويل من التفاف النص دون إزاحة عناصر التحكم المثبتة عند الحافة.",
          )}
          leading={<PackageSearch aria-hidden="true" className="size-4 text-muted-foreground" />}
          controlsLabel={t("Reporting controls", "عناصر تحكم التقارير")}
          controls={
            <>
              <Select defaultValue="month">
                <SelectTrigger className="w-40" aria-label={t("Reporting period", "فترة التقرير")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">{t("7 days", "٧ أيام")}</SelectItem>
                  <SelectItem value="month">{t("30 days", "٣٠ يومًا")}</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm">{t("Export", "تصدير")}</Button>
            </>
          }
        />
        <CardContent>{t("Card content", "محتوى البطاقة")}</CardContent>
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
