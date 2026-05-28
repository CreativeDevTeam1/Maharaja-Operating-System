"use client";

import { AlertCircle, AlertTriangle, BadgeAlert, Calendar, FileWarning, TrendingUp } from "lucide-react";
import { AlertCard, Badge, toneBadge, toneIcon } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type AlertsSlice, type LanguageCode } from "../../domain/types";

export function AlertsMonitoringSection({ slice, language }: { slice: AlertsSlice; language: LanguageCode }) {
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <div>
      <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
        <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["danger"])}>
          <BadgeAlert className="size-4" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-foreground rtl:text-right">{t("Alerts & Monitoring", "التنبيهات والمراقبة")}</h2>
          <p className="text-xs text-muted-foreground rtl:text-right">{t("Live inventory risk across all categories", "مخاطر المخزون الحية عبر جميع الفئات")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 [&>*:last-child:nth-child(odd)]:lg:col-span-2 gap-3 sm:gap-4">
        <AlertCard
          icon={AlertTriangle}
          title={t("Low Stock", "مخزون منخفض")}
          count={slice.lowStock.length}
          tone="warning"
          actionLabel={t("View all low-stock items", "عرض جميع الأصناف المنخفضة")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=LOW_STOCK"
        >
          {slice.lowStock.map((item) => (
            <div
              key={item.name.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <span className="text-xs text-foreground truncate">{text(item.name)}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-xs font-semibold text-yellow-700 dark:text-yellow-400">{item.value} units</span>
              </div>
            </div>
          ))}
        </AlertCard>

        <AlertCard
          icon={Calendar}
          title={t("Expiry Alerts", "تنبيهات الصلاحية")}
          count={slice.expiry.length}
          tone="danger"
          actionLabel={t("Review expiry queue", "مراجعة قائمة الصلاحية")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=NEAR_EXPIRY"
        >
          {slice.expiry.map((item) => (
            <div
              key={item.name.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <span className="text-xs text-foreground truncate">{text(item.name)}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={cn("font-mono text-xs font-semibold", {
                    "text-red-700 dark:text-red-400": item.tone === "danger",
                    "text-yellow-700 dark:text-yellow-400": item.tone === "warning",
                  })}
                >
                  {text(item.remaining)}
                </span>
              </div>
            </div>
          ))}
        </AlertCard>

        <AlertCard
          icon={TrendingUp}
          title={t("WAC Price Spikes", "ارتفاع أسعار WAC")}
          count={slice.wacSpikes.length}
          tone="warning"
          actionLabel={t("Review WAC variances", "مراجعة انحرافات WAC")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=WAC_SPIKE"
        >
          {slice.wacSpikes.map((item) => (
            <div
              key={item.name.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs text-foreground truncate rtl:text-right">{text(item.name)}</p>
                <p className="text-[11px] text-muted-foreground font-mono rtl:text-right">
                  {t("Prev", "السابق")}: {item.previousWac}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-yellow-600 dark:text-yellow-400 shrink-0">{item.delta}</span>
            </div>
          ))}
        </AlertCard>

        <AlertCard
          icon={FileWarning}
          title={t("Delivery >48 h", "توصيل >48 h")}
          count={slice.deliveryExceptions.length}
          tone="danger"
          actionLabel={t("Review all exceptions", "مراجعة الاستثناءات")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=DELIVERY_PARTIAL_48H"
        >
          {slice.deliveryExceptions.map((item) => (
            <div
              key={item.ref}
              className="px-3 sm:px-5 py-2.5 sm:py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-foreground">{item.ref}</span>
                <span className="font-mono text-xs font-semibold text-red-700 dark:text-red-400">{item.age}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 rtl:text-right">{text(item.party)}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 rtl:text-right">
                {text(item.note)} · {item.lines} {t("lines", "lines")}
              </p>
            </div>
          ))}
        </AlertCard>

        <AlertCard
          icon={AlertCircle}
          title={t("Finance Push Failures", "فشل الدفع المالي")}
          count={slice.financeFailures.length}
          tone="danger"
          actionLabel={t("Retry failed push", "إعادة الإرسال الفاشل")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=FINANCE_PUSH_FAILURE"
        >
          <div className="px-3 sm:px-5 py-3 sm:py-4 space-y-3">
            {slice.financeFailures.map((item) => (
              <div key={item.ref} className="rounded-xl border border-red-500/30 bg-red-500/[0.06] p-3 sm:p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-red-700 dark:text-red-400">{item.ref}</span>
                  <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.danger)}>
                    {t("Failed", "فشل")}
                  </Badge>
                </div>
                <p className="text-xs text-foreground font-medium rtl:text-right">{text(item.party)}</p>
                <p className="font-mono text-sm font-bold text-foreground rtl:text-right">{item.amount}</p>
                <p className="text-[11px] text-muted-foreground rtl:text-right">{text(item.failureNote)}</p>
              </div>
            ))}
          </div>
        </AlertCard>
      </div>
    </div>
  );
}
