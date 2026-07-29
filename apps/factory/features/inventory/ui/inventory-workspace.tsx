"use client";

import { AlertOctagon, Hourglass } from "lucide-react";
import { localizeValidationMessage, translateKey } from "@/lib";
import { Badge, NotificationEffect, Skeleton, toneBadge, useLanguagePreference } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useInventoryWorkspace } from "../application/use-inventory-workspace";
import { type LanguageCode } from "../domain/types";
import { GoodsReceivingSection } from "./sections/goods-receiving";
import { KitchenDispatchSection } from "./sections/kitchen-dispatch";
import { BranchDistributionSection } from "./sections/branch-distribution";
import { EmployeeConsumptionSection } from "./sections/employee-consumption";
import { InventoryAdjustmentsSection } from "./sections/inventory-adjustments";
import { CurrentStockSection } from "./sections/current-stock";
import { AlertsMonitoringSection } from "./sections/alerts-monitoring";
import { DocumentsSection } from "./sections/documents";

export function InventoryWorkspace() {
  const state = useInventoryWorkspace();
  const { language } = useLanguagePreference();
  const lang: LanguageCode = language === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);

  if (state.status === "loading") {
    return (
      <div className="p-3 sm:p-4 lg:p-6 space-y-6">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <NotificationEffect
        id="inventory-workspace-load-error"
        variant="error"
        description={localizeValidationMessage(state.error)}
      />
    );
  }

  const data = state.data;
  const now = new Date().toLocaleDateString(isRtl ? "ar-EG-u-ca-gregory-nu-latn" : "en-GB", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-10 sm:space-y-14 lg:space-y-20" dir={isRtl ? "rtl" : "ltr"}>
      <section className="space-y-4 sm:space-y-5">
        <div className="flex items-start justify-between gap-2 sm:gap-4 flex-wrap">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground text-start">
              {t("inventory.inventoryWorkspace")}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5 text-start">{now}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className={cn("gap-1.5 py-1 px-2.5 text-xs", toneBadge["danger"])}>
              <AlertOctagon className="size-3" />
              {t("inventory.urgentCount", { count: data.urgentCount })}
            </Badge>
            <Badge variant="outline" className={cn("gap-1.5 py-1 px-2.5 text-xs", toneBadge["warning"])}>
              <Hourglass className="size-3" />
              {t("inventory.pendingCount", { count: data.pendingCount })}
            </Badge>
          </div>
        </div>

        <GoodsReceivingSection slice={data.goodsReceiving} language={lang} />
      </section>

      <KitchenDispatchSection slice={data.kitchenDispatch} language={lang} />
      <BranchDistributionSection slice={data.branchDistribution} language={lang} />
      <EmployeeConsumptionSection slice={data.employeeConsumption} language={lang} />
      <InventoryAdjustmentsSection slice={data.inventoryAdjustments} language={lang} />
      <CurrentStockSection rows={data.currentStock} language={lang} />
      <AlertsMonitoringSection slice={data.alerts} language={lang} />
      <DocumentsSection
        slice={data.documents}
        financeFailures={data.alerts.financeFailures}
        language={lang}
      />
    </div>
  );
}
