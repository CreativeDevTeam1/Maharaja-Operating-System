"use client";

import { AlertCircle, AlertTriangle, BadgeAlert, Calendar, FileWarning, TrendingUp } from "lucide-react";
import { translateKey } from "@/lib";
import { AlertCard, Badge, toneBadge, toneIcon } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type AlertsSlice, type LanguageCode } from "../../domain/types";

export function AlertsMonitoringSection({ slice, language }: { slice: AlertsSlice; language: LanguageCode }) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <div>
      <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
        <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["danger"])}>
          <BadgeAlert className="size-4" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-foreground text-start">{t("inventory.alertsMonitoring")}</h2>
          <p className="text-xs text-muted-foreground text-start">{t("inventory.liveInventoryRiskAcrossAllCategories")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 [&>*:last-child:nth-child(odd)]:lg:col-span-2 gap-3 sm:gap-4">
        <AlertCard
          icon={AlertTriangle}
          title={t("inventory.lowStock")}
          count={slice.lowStock.length}
          tone="warning"
          actionLabel={t("inventory.viewAllLowStockItems")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=LOW_STOCK"
        >
          {slice.lowStock.map((item) => (
            <div
              key={item.name.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <span className="text-xs text-foreground truncate">{text(item.name)}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-xs font-semibold text-warning-foreground dark:text-warning-foreground">{item.value}</span>
              </div>
            </div>
          ))}
        </AlertCard>

        <AlertCard
          icon={Calendar}
          title={t("inventory.expiryAlerts")}
          count={slice.expiry.length}
          tone="danger"
          actionLabel={t("inventory.reviewExpiryQueue")}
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
                    "text-danger-foreground dark:text-danger-foreground": item.tone === "danger",
                    "text-warning-foreground dark:text-warning-foreground": item.tone === "warning",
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
          title={t("inventory.wacPriceSpikes")}
          count={slice.wacSpikes.length}
          tone="warning"
          actionLabel={t("inventory.reviewWacVariances")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=WAC_SPIKE"
        >
          {slice.wacSpikes.map((item) => (
            <div
              key={item.name.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs text-foreground truncate text-start">{text(item.name)}</p>
                <p className="text-[11px] text-muted-foreground font-mono text-start">
                  {t("inventory.prev")}: {item.previousWac}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-warning-foreground dark:text-warning-foreground shrink-0">{item.delta}</span>
            </div>
          ))}
        </AlertCard>

        <AlertCard
          icon={FileWarning}
          title={t("inventory.delivery48H")}
          count={slice.deliveryExceptions.length}
          tone="danger"
          actionLabel={t("inventory.reviewAllExceptions")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=DELIVERY_PARTIAL_48H"
        >
          {slice.deliveryExceptions.map((item) => (
            <div
              key={item.ref}
              className="px-3 sm:px-5 py-2.5 sm:py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-foreground">{item.ref}</span>
                <span className="font-mono text-xs font-semibold text-danger-foreground dark:text-danger-foreground">{item.age}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 text-start">{text(item.party)}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 text-start">
                {text(item.note)} · {item.lines} {t("inventory.lines")}
              </p>
            </div>
          ))}
        </AlertCard>

        <AlertCard
          icon={AlertCircle}
          title={t("inventory.financePushFailures")}
          count={slice.financeFailures.length}
          tone="danger"
          actionLabel={t("inventory.retryFailedPush")}
          actionHref="/dashboard/inventory/alerts-monitoring?category=FINANCE_PUSH_FAILURE"
        >
          <div className="px-3 sm:px-5 py-3 sm:py-4 space-y-3">
            {slice.financeFailures.map((item) => (
              <div key={item.ref} className="rounded-xl border border-danger/30 bg-danger/[0.06] p-3 sm:p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-danger-foreground dark:text-danger-foreground">{item.ref}</span>
                  <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.danger)}>
                    {t("inventory.failed")}
                  </Badge>
                </div>
                <p className="text-xs text-foreground font-medium text-start">{text(item.party)}</p>
                <p className="font-mono text-sm font-bold text-foreground text-start">{item.amount}</p>
                <p className="text-[11px] text-muted-foreground text-start">{text(item.failureNote)}</p>
              </div>
            ))}
          </div>
        </AlertCard>
      </div>
    </div>
  );
}
