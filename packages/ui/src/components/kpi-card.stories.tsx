import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import {
  AlertTriangleIcon,
  BoxesIcon,
  CircleDollarSignIcon,
  Clock3Icon,
  PackageIcon,
  TruckIcon,
} from "lucide-react"
import { KpiCard, KpiCardGrid } from "./kpi-card"

const meta: Meta<typeof KpiCard> = {
  title: "UI/KpiCard",
  component: KpiCard,
  tags: ["autodocs", "kpi"],
  parameters: {
    docs: {
      description: {
        component:
          "Enterprise KPI summary with a stable label, context, value, and footer hierarchy. Icons support recognition, while semantic color is reserved for status and trend meaning.",
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof KpiCard>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)

    return (
      <KpiCardGrid className="w-full max-w-4xl">
        <KpiCard
          icon={CircleDollarSignIcon}
          label={t("Inventory value", "قيمة المخزون")}
          value="60.5K"
          sub={t("Across 12 active SKUs", "عبر 12 صنفاً نشطاً")}
          tone="primary"
        />
        <KpiCard
          icon={TruckIcon}
          label={t("Pending approvals", "الموافقات المعلقة")}
          value="23"
          sub={t("Factory-wide approval queue", "قائمة الموافقات على مستوى المصنع")}
          tone="warning"
        />
        <KpiCard
          icon={BoxesIcon}
          label={t("Active batches", "الدفعات النشطة")}
          value="11"
          sub={t("Currently in production", "قيد الإنتاج حالياً")}
          tone="success"
        />
      </KpiCardGrid>
    )
  },
}

export const WithTrendAndAction: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)

    return (
      <div className="w-full max-w-xs">
        <KpiCard
          icon={PackageIcon}
          label={t("Stock availability", "توفر المخزون")}
          value="96.4%"
          sub={t("Past 30 days", "آخر 30 يوماً")}
          tone="success"
          trend={{
            value: "2.3%",
            direction: "up",
            sentiment: "success",
            label: t("vs prior period", "مقابل الفترة السابقة"),
            accessibleLabel: t("Up 2.3 percent", "ارتفاع بنسبة 2.3 بالمائة"),
          }}
          action={<a href="#kpi-details">{t("View details", "عرض التفاصيل")}</a>}
        />
      </div>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await expect(canvas.getByRole("link")).toHaveFocus()
  },
}

export const AdaptiveLayout: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)

    return (
      <div className="w-full max-w-5xl space-y-6" data-testid="adaptive-kpi-layout">
        {[1, 2, 3, 4].map((count) => (
          <section key={count} aria-label={t(`${count} KPI cards`, `${count} بطاقات مؤشرات`)}>
            <KpiCardGrid data-testid={`kpi-grid-${count}`}>
              {Array.from({ length: count }, (_, index) => (
                <KpiCard
                  key={index}
                  icon={BoxesIcon}
                  label={t(`Metric ${index + 1}`, `المؤشر ${index + 1}`)}
                  value={String((index + 1) * 10)}
                  sub={t("Adaptive KPI summary", "ملخص مؤشر متكيف")}
                  tone={index === 0 ? "primary" : "default"}
                  action={(
                    <a href={`#metric-${count}-${index + 1}`}>
                      {t(`View metric ${index + 1}`, `عرض المؤشر ${index + 1}`)}
                    </a>
                  )}
                />
              ))}
            </KpiCardGrid>
          </section>
        ))}
      </div>
    )
  },
}

export const OperationalStates: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)

    return (
      <KpiCardGrid className="w-full max-w-4xl">
        <KpiCard
          icon={Clock3Icon}
          label={t("Loading metric", "جارٍ تحميل المؤشر")}
          state="loading"
          stateMessage={t("Loading metric data", "جارٍ تحميل بيانات المؤشر")}
          accessibilityLabel={t("Loading metric data", "جارٍ تحميل بيانات المؤشر")}
        />
        <KpiCard
          icon={PackageIcon}
          label={t("Near-expiry batches", "الدفعات القريبة من الانتهاء")}
          state="empty"
          stateMessage={t("No data for this period", "لا توجد بيانات لهذه الفترة")}
        />
        <KpiCard
          icon={AlertTriangleIcon}
          label={t("Financial push log", "سجل الإرسال المالي")}
          state="error"
          stateMessage={t("Metric unavailable", "المؤشر غير متاح")}
          accessibilityLabel={t("Financial push log metric unavailable", "مؤشر سجل الإرسال المالي غير متاح")}
        />
      </KpiCardGrid>
    )
  },
}

export const LongContent: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)

    return (
      <div className="w-64 max-w-full">
        <KpiCard
          icon={AlertTriangleIcon}
          label={t(
            "Requests awaiting inventory reconciliation approval",
            "الطلبات التي تنتظر الموافقة على تسوية المخزون",
          )}
          value="12,845,920.75"
          sub={t(
            "Across all factory and kitchen locations",
            "عبر جميع مواقع المصنع والمطابخ",
          )}
          tone="warning"
        />
      </div>
    )
  },
}

export const AllTones: Story = {
  render: () => (
    <div className="w-full max-w-5xl space-y-4">
      <KpiCardGrid>
        <KpiCard icon={PackageIcon} tone="default" label="Default" value="120" />
        <KpiCard icon={CircleDollarSignIcon} tone="primary" label="Primary" value="9.8K" />
        <KpiCard icon={TruckIcon} tone="info" label="Information" value="45" />
        <KpiCard icon={BoxesIcon} tone="success" label="Success" value="98%" />
      </KpiCardGrid>
      <KpiCardGrid>
        <KpiCard icon={AlertTriangleIcon} tone="warning" label="Warning" value="7" />
        <KpiCard icon={AlertTriangleIcon} tone="danger" label="Danger" value="3" />
        <KpiCard icon={Clock3Icon} tone="muted" label="Muted" value={"\u2014"} />
      </KpiCardGrid>
    </div>
  ),
}
