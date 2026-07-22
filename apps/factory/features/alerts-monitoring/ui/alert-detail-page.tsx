"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BellOff,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Flag,
  Mail,
  MapPin,
  PackageSearch,
  ReceiptText,
  ShieldAlert,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Truck,
} from "lucide-react";
import { Badge, Button, DetailsPopoverGrid, DetailsPopoverItem, ViewDetailsPopover } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  ActionGroup,
  Metric,
  MetricGrid,
  OutcomeRow,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
} from "@/components";
import { useFactoryTranslation, toneSurface } from "../../../lib";
import { useAlertDetail } from "../application/use-alert-detail";
import { canMarkResolved } from "../domain/resolution";
import {
  categoryIconClass,
  categoryMeta,
  detailCategoryLabel,
  priorityBadgeClass,
  priorityLabel,
  statusBadgeClass,
  statusLabel,
} from "./styles";

export function AlertDetailPage() {
  const { t, isRtl, dir } = useFactoryTranslation();
  const { alert, setStatus } = useAlertDetail();

  const meta = categoryMeta[alert.category];
  const Icon = meta.icon;
  const isResolved = alert.status === "resolved";
  const canResolve = canMarkResolved(alert);

  function moduleLabel(value: string): string {
    const map: Record<string, string> = {
      SKUs: t("alertsMonitoring.skus"),
      "Kitchen Dispatch Queue": t("alertsMonitoring.kitchenDispatchQueue"),
      "Inventory Adjustment": t("alertsMonitoring.inventoryAdjustment"),
      "Goods Receipts": t("alertsMonitoring.goodsReceipts"),
      "Branch Direct Distribution": t("alertsMonitoring.branchDirectDistribution"),
    };
    return map[value] ?? value;
  }

  return (
    <PageContainer>
      {/* Custom-toned icon to reflect the alert category instead of the standard PageHeader tone. */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", categoryIconClass(meta.tone))}>
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{detailCategoryLabel(alert.category, isRtl)}</h1>
              <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(alert.priority))}>
                <Flag className="me-1 size-3" />
                {priorityLabel(alert.priority, t)}
              </Badge>
              <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(alert.status))}>
                {statusLabel(alert.status, t)}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="font-mono font-semibold">{alert.alertId}</span>
              {" · "}
              {t("alertsMonitoring.created")} {alert.createdAt}
              {" · "}
              {t("alertsMonitoring.linkedModule")} {moduleLabel(alert.linkedModule)}
            </p>
          </div>
        </div>
        <ActionGroup>
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/alerts-monitoring">
              <ArrowLeft className="size-3.5" />
              {t("alertsMonitoring.backToAlerts")}
            </a>
          </Button>
          <Button size="sm" asChild>
            <a href={alert.linkedHref}>
              <ExternalLink className="size-3.5" />
              {t("alertsMonitoring.openLinkedRecord")}
            </a>
          </Button>
        </ActionGroup>
      </section>

      {alert.priority === "Critical" && !isResolved ? (
        <StatusBanner
          tone="danger"
          icon={ShieldAlert}
          title={t("alertsMonitoring.criticalAlert")}
          description={t("alertsMonitoring.acknowledgeAndTakeActionImmediatelyThis")}
        />
      ) : null}
      {alert.status === "snoozed" ? (
        <div className={cn("rounded-md border", toneSurface.default)}>
          <div className="flex items-start gap-2 p-3">
            <BellOff className="mt-0.5 size-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{t("alertsMonitoring.snoozed")}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t("alertsMonitoring.thisAlertIsSnoozedItWill")}</p>
            </div>
          </div>
        </div>
      ) : null}
      {isResolved ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("alertsMonitoring.resolved")}
          description={t("alertsMonitoring.thisAlertHasBeenMarkedResolved")}
        />
      ) : null}

      <SectionCard
        icon={AlertCircle}
        title={t("alertsMonitoring.alertDetail")}
        description={t("alertsMonitoring.whyThisAlertFiredAndWhat")}
        contentClassName="space-y-3"
      >
        <OutcomeRow icon={AlertCircle} label={t("alertsMonitoring.triggerReason")} value={alert.triggerReason} />
        <MetricGrid columns={3}>
          <Metric icon={PackageSearch} label={t("alertsMonitoring.relatedEntity")} value={alert.affectedEntity} />
          <Metric icon={MapPin} label={t("alertsMonitoring.location")} value={alert.location} />
          <Metric icon={ReceiptText} label={t("alertsMonitoring.linkedRecord")} value={alert.linkedRecord} />
          <Metric icon={SlidersHorizontal} label={alert.currentValueLabel} value={alert.currentValue} tone="warning" />
          <Metric icon={Target} label={alert.thresholdLabel} value={alert.threshold} />
          <Metric icon={Clock} label={t("alertsMonitoring.createdTime")} value={alert.createdAt} />
        </MetricGrid>
        <OutcomeRow icon={ShieldAlert} label={t("alertsMonitoring.businessImpact")} value={alert.businessImpact} />
      </SectionCard>

      {alert.category === "LOW_STOCK" ? (
        <SectionCard
          icon={AlertTriangle}
          title={t("alertsMonitoring.lowStockDetails")}
          description={t("alertsMonitoring.currentStockVersusThe5000")}
          contentClassName="space-y-3"
        >
          <MetricGrid columns={3}>
            <Metric icon={PackageSearch} label={t("alertsMonitoring.relatedSku")} value={alert.sku} />
            <Metric icon={SlidersHorizontal} label={t("alertsMonitoring.currentStock")} value={alert.currentValue} tone="warning" />
            <Metric icon={Target} label={t("alertsMonitoring.threshold")} value={alert.threshold} />
          </MetricGrid>
          <Button className="w-full gap-1.5 sm:w-auto">
            <Mail className="size-3.5" />
            {t("alertsMonitoring.forwardToPurchasing")}
          </Button>
        </SectionCard>
      ) : null}

      {alert.category === "NEAR_EXPIRY" || alert.category === "EXPIRED" ? (
        <SectionCard
          icon={Calendar}
          title={alert.category === "EXPIRED" ? t("alertsMonitoring.expiredBatchDetails") : t("alertsMonitoring.nearExpiryBatchDetails")}
          description={alert.category === "EXPIRED"
            ? t("alertsMonitoring.quarantineTheBatchAndCreateAn")
            : t("alertsMonitoring.prioritiseFefoDispatchToClearStock")}
          contentClassName="space-y-3"
        >
          <MetricGrid columns={3}>
            <Metric icon={ReceiptText} label={t("alertsMonitoring.batchId")} value={alert.batchId ?? "—"} />
            <Metric icon={Calendar} label={t("alertsMonitoring.expiryDate")} value={alert.expiryDate ?? "—"} tone={alert.category === "EXPIRED" ? "danger" : "warning"} />
            <Metric icon={PackageSearch} label={t("alertsMonitoring.remainingQuantity")} value={alert.remainingQuantity ?? "—"} tone={alert.category === "EXPIRED" ? "danger" : "warning"} />
          </MetricGrid>
          <Button className="w-full gap-1.5 sm:w-auto" asChild>
            <a href="/dashboard/inventory/inventory-adjustment">
              <SlidersHorizontal className="size-3.5" />
              {t("alertsMonitoring.createAdjustment")}
            </a>
          </Button>
        </SectionCard>
      ) : null}

      {alert.category === "WAC_SPIKE" ? (
        <SectionCard
          icon={TrendingUp}
          title={t("alertsMonitoring.wacPriceSpikeDetails")}
          description={t("alertsMonitoring.compareTheNewWacAgainstThe")}
          contentClassName="space-y-3"
        >
          <MetricGrid columns={4}>
            <Metric icon={ReceiptText} label={t("alertsMonitoring.oldWac")} value={alert.oldWac != null ? `EGP ${alert.oldWac.toFixed(2)}` : "—"} />
            <Metric icon={ReceiptText} label={t("alertsMonitoring.newWac")} value={alert.newWac != null ? `EGP ${alert.newWac.toFixed(2)}` : "—"} tone="warning" />
            <Metric icon={Target} label={t("alertsMonitoring.30DayAverage")} value={alert.thirtyDayAvgWac != null ? `EGP ${alert.thirtyDayAvgWac.toFixed(2)}` : "—"} />
            <Metric icon={TrendingUp} label={t("alertsMonitoring.increase")} value={alert.wacPercentIncrease != null ? `+${alert.wacPercentIncrease.toFixed(1)}%` : "—"} tone="danger" />
          </MetricGrid>
          <Button className="w-full gap-1.5 sm:w-auto" asChild>
            <a href="/dashboard/inventory/goods-receipts/saved">
              <ReceiptText className="size-3.5" />
              {t("alertsMonitoring.reviewReceipt")}
            </a>
          </Button>
        </SectionCard>
      ) : null}

      {alert.category === "DELIVERY_PARTIAL_48H" || alert.category === "DELIVERY_EXCEPTION" ? (
        <SectionCard
          icon={Truck}
          title={alert.category === "DELIVERY_PARTIAL_48H" ? t("alertsMonitoring.partialDelivery48hDetails") : t("alertsMonitoring.deliveryExceptionDetails")}
          description={t("alertsMonitoring.reconcileTheRemainingBalanceAgainstThe")}
          contentClassName="space-y-3"
        >
          <MetricGrid columns={3}>
            <Metric icon={ReceiptText} label={t("alertsMonitoring.requestId")} value={alert.requestId ?? "—"} />
            <Metric icon={PackageSearch} label={t("alertsMonitoring.approvedQuantity")} value={alert.approvedQuantity ?? "—"} />
            <Metric icon={Truck} label={t("alertsMonitoring.dispatchedQuantity")} value={alert.dispatchedQuantity ?? "—"} />
            <Metric icon={ClipboardCheck} label={t("alertsMonitoring.receivedQuantity")} value={alert.receivedQuantity ?? "—"} />
            <Metric icon={SlidersHorizontal} label={t("alertsMonitoring.remainingBalance")} value={alert.remainingBalance ?? "—"} tone="warning" />
            <Metric icon={Clock} label={t("alertsMonitoring.age")} value={alert.ageHours != null ? `${alert.ageHours} h` : "—"} tone={alert.ageHours && alert.ageHours > 48 ? "danger" : "warning"} />
          </MetricGrid>
          <div className="flex flex-wrap gap-2">
            <Button className="gap-1.5" asChild>
              <a href={alert.linkedHref}>
                <BookOpen className="size-3.5" />
                {t("alertsMonitoring.openDeliveryLedger")}
              </a>
            </Button>
            <Button variant="outline" className="gap-1.5" onClick={() => setStatus("resolved")} disabled={!canResolve}>
              <ShieldAlert className="size-3.5" />
              {t("alertsMonitoring.escalateToGm")}
            </Button>
          </div>
        </SectionCard>
      ) : null}

      {alert.category === "FINANCE_PUSH_FAILURE" ? (
        <SectionCard
          icon={AlertCircle}
          title={t("alertsMonitoring.financePushFailureDetails")}
          description={t("alertsMonitoring.reviewTheFailingRecordAndDecide")}
          contentClassName="space-y-3"
        >
          <MetricGrid columns={3}>
            <Metric icon={ReceiptText} label={t("alertsMonitoring.failedRecordType")} value={alert.failedRecordType ?? "—"} />
            <Metric icon={ReceiptText} label={t("alertsMonitoring.recordId")} value={alert.failedRecord ?? "—"} tone="danger" />
            <Metric icon={TrendingUp} label={t("alertsMonitoring.retryCount")} value={alert.retryCount ?? 0} tone="danger" />
          </MetricGrid>
          <OutcomeRow icon={AlertCircle} label={t("alertsMonitoring.errorMessage")} value={alert.errorMessage ?? t("alertsMonitoring.noErrorMessageCaptured")} />
          <ViewDetailsPopover
            trigger={<Button className="w-full gap-1.5 sm:w-auto"><ExternalLink className="size-3.5" />{t("alertsMonitoring.viewDocument")}</Button>}
            title={t("alertsMonitoring.viewDocument")}
            description={alert.failedRecord ?? alert.linkedRecord}
            closeLabel={t("Close details", "إغلاق التفاصيل")}
            side={isRtl ? "left" : "right"}
            align="start"
            dir={dir}
          >
            <DetailsPopoverGrid>
              <DetailsPopoverItem label={t("alertsMonitoring.failedRecordType")} value={alert.failedRecordType ?? t("Not available", "غير متاح")} />
              <DetailsPopoverItem label={t("alertsMonitoring.recordId")} value={alert.failedRecord ?? t("Not available", "غير متاح")} />
              <DetailsPopoverItem label={t("alertsMonitoring.linkedModule")} value={moduleLabel(alert.linkedModule)} />
              <DetailsPopoverItem label={t("alertsMonitoring.status")} value={statusLabel(alert.status, t)} />
              <DetailsPopoverItem label={t("alertsMonitoring.retryCount")} value={String(alert.retryCount ?? 0)} />
              <DetailsPopoverItem label={t("alertsMonitoring.createdTime")} value={alert.createdAt} />
              <DetailsPopoverItem wide label={t("alertsMonitoring.errorMessage")} value={alert.errorMessage ?? t("alertsMonitoring.noErrorMessageCaptured")} />
            </DetailsPopoverGrid>
          </ViewDetailsPopover>
        </SectionCard>
      ) : null}

      <SectionCard
        icon={SlidersHorizontal}
        title={t("alertsMonitoring.actions")}
        description={t("alertsMonitoring.availableActionsForThisAlert")}
        contentClassName="space-y-3"
      >
        <ActionGroup align="start">
          <Button className="gap-1.5" disabled={isResolved || alert.status === "active"} onClick={() => setStatus("active")}>
            <CheckCircle2 className="size-3.5" />
            {t("alertsMonitoring.acknowledge")}
          </Button>
          <Button variant="outline" className="gap-1.5" asChild>
            <a href={alert.linkedHref}>
              <ArrowUpRight className="size-3.5" />
              {t("alertsMonitoring.openLinkedRecord")}
            </a>
          </Button>
          {alert.category === "LOW_STOCK" ? (
            <Button variant="outline" className="gap-1.5">
              <Mail className="size-3.5" />
              {t("alertsMonitoring.forwardToPurchasing")}
            </Button>
          ) : null}
          <Button variant="outline" className="gap-1.5" disabled={isResolved}>
            <ShieldAlert className="size-3.5" />
            {t("alertsMonitoring.escalateToGm")}
          </Button>
          <Button variant="outline" className="gap-1.5 sm:ms-auto" disabled={!canResolve} onClick={() => setStatus("resolved")}>
            <CheckCircle2 className="size-3.5" />
            {t("alertsMonitoring.markResolved")}
          </Button>
        </ActionGroup>
        {!canResolve && !isResolved ? (
          <p className="text-[11px] text-muted-foreground">
            {alert.category === "FINANCE_PUSH_FAILURE"
              ? t("alertsMonitoring.retryThePushAtLeastOnce")
              : alert.category === "DELIVERY_PARTIAL_48H" || alert.category === "DELIVERY_EXCEPTION"
              ? t("alertsMonitoring.reconcileTheDeliveryToZeroRemaining")
              : t("alertsMonitoring.acknowledgeTheAlertFirst")}
          </p>
        ) : null}
      </SectionCard>
    </PageContainer>
  );
}
