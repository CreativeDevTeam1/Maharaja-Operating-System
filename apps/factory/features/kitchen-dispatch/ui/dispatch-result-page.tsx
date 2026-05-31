"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  PackageCheck,
  Plus,
  Send,
  Truck,
} from "lucide-react";
import { Badge, Button, Separator } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  Metric,
  MetricGrid,
  OutcomeRow,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useDispatchResult } from "../application/use-dispatch-result";
import { formatGrams } from "../domain/formatting";

export function DispatchResultPage() {
  const { t } = useFactoryTranslation();
  const result = useDispatchResult();

  function statusLabel(status: typeof result.deliveryLedger.currentRequestStatus) {
    if (status === "PARTIALLY_FULFILLED") return t("kitchenDispatch.partiallyFulfilled_2");
    if (status === "FULFILLED") return t("kitchenDispatch.fulfilled");
    return t("kitchenDispatch.approved");
  }

  return (
    <PageContainer>
      <PageHeader
        icon={CheckCircle2}
        iconTone="success"
        title={t("kitchenDispatch.kitchenDispatchResult")}
        description={t("kitchenDispatch.physicalDispatchRecordedDeliveryLedgerUpdated")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory/kitchen-dispatch-queue">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("kitchenDispatch.backToKitchenDispatchQueue")}
              </a>
            </Button>
            <Button size="sm" asChild>
              <a href="/dashboard/inventory/kitchen-dispatch-queue/record-dispatch">
                <Plus className="size-3.5" />
                {t("kitchenDispatch.recordAnotherDispatch")}
              </a>
            </Button>
          </>
        }
      />

      {result.warnings.partialDispatch ? (
        <StatusBanner
          tone="warning"
          icon={AlertTriangle}
          title={t("kitchenDispatch.partialDispatchWarning")}
          description={t("kitchenDispatch.theDispatchedQuantityIsLessThan")}
        />
      ) : null}

      {result.warnings.escalation48h ? (
        <StatusBanner
          tone="danger"
          icon={Clock}
          title={t("kitchenDispatch.48HourEscalationWarning")}
          description={t("kitchenDispatch.aPartialRequestRemainsOpenLong")}
        />
      ) : null}

      <SectionCard
        icon={Truck}
        title={t("kitchenDispatch.resultSummary")}
        description={t("kitchenDispatch.confirmationOfThePhysicalDispatchEvent")}
      >
        <MetricGrid columns={4}>
          <Metric icon={CheckCircle2} label={t("kitchenDispatch.dispatchStatus")} value={result.dispatchStatus} tone="success" />
          <Metric icon={ClipboardCheck} label={t("kitchenDispatch.requestId")} value={result.requestId} />
          <Metric icon={PackageCheck} label={t("kitchenDispatch.kitchen")} value={result.kitchen} />
          <Metric icon={PackageCheck} label={t("kitchenDispatch.sku")} value={result.sku} />
          <Metric icon={Truck} label={t("kitchenDispatch.dispatchedQuantityInGrams")} value={formatGrams(result.dispatchedQuantityGrams)} tone="info" />
          <Metric icon={FileText} label={t("kitchenDispatch.dispatchedBy")} value={result.dispatchedBy} />
          <Metric icon={Clock} label={t("kitchenDispatch.dispatchedAt")} value={result.dispatchedAt} />
          <Metric
            icon={BookOpen}
            label={t("kitchenDispatch.remainingBalance")}
            value={formatGrams(result.remainingBalance)}
            tone={result.remainingBalance > 0 ? "warning" : "success"}
          />
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={BookOpen}
        title={t("kitchenDispatch.deliveryLedger")}
        description={t("kitchenDispatch.howTheRequestDeliveryLedgerChanged")}
      >
        <MetricGrid columns={3}>
          <Metric icon={PackageCheck} label={t("kitchenDispatch.approvedQuantity")} value={formatGrams(result.deliveryLedger.approvedQuantity)} />
          <Metric icon={Truck} label={t("kitchenDispatch.cumulativeDispatched")} value={formatGrams(result.deliveryLedger.cumulativeDispatched)} tone="info" />
          <Metric icon={CheckCircle2} label={t("kitchenDispatch.cumulativeReceived")} value={formatGrams(result.deliveryLedger.cumulativeReceived)} />
          <Metric
            icon={BookOpen}
            label={t("kitchenDispatch.remainingBalance")}
            value={formatGrams(result.deliveryLedger.remainingBalance)}
            tone={result.deliveryLedger.remainingBalance > 0 ? "warning" : "success"}
          />
          <Metric icon={Clock} label={t("kitchenDispatch.lastUpdatedTime")} value={result.deliveryLedger.lastUpdatedTime} />
          <Metric
            icon={ClipboardCheck}
            label={t("kitchenDispatch.currentRequestStatus")}
            value={statusLabel(result.deliveryLedger.currentRequestStatus)}
            tone={result.deliveryLedger.currentRequestStatus === "PARTIALLY_FULFILLED" ? "warning" : "success"}
          />
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={Send}
        title={t("kitchenDispatch.systemRecordsCreatedUpdated")}
        description={t("kitchenDispatch.operationalRecordsWrittenByTheDispatch")}
      >
        <div className="grid gap-2.5 md:grid-cols-2">
          <OutcomeRow icon={Truck} label={t("kitchenDispatch.kitchendeliveryRecord")} value={result.systemRecords.kitchenDeliveryRecord} />
          <OutcomeRow icon={BookOpen} label={t("kitchenDispatch.deliveryledgerUpdate")} value={result.systemRecords.deliveryLedgerUpdate} />
          <OutcomeRow icon={ClipboardCheck} label={t("kitchenDispatch.requestStatusUpdate")} value={statusLabel(result.deliveryLedger.currentRequestStatus)} />
          <OutcomeRow icon={Bell} label={t("kitchenDispatch.realTimeNotificationSentToKitchen")} value={t(result.systemRecords.realtimeNotification, "تم الإرسال إلى مدير المطبخ")} />
        </div>
      </SectionCard>

      <SectionCard icon={PackageCheck} title={t("kitchenDispatch.warningsFollowUp")} contentClassName="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2 sm:flex-1">
            <span className="text-xs text-foreground">{t("kitchenDispatch.partialDispatchWarning")}</span>
            <Badge
              variant="outline"
              className={cn(
                "h-5 text-[10px]",
                result.warnings.partialDispatch
                  ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
                  : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
              )}
            >
              {result.warnings.partialDispatch ? t("kitchenDispatch.triggered") : t("kitchenDispatch.clear")}
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2 sm:flex-1">
            <span className="text-xs text-foreground">{t("kitchenDispatch.48HourEscalationWarning")}</span>
            <Badge
              variant="outline"
              className={cn(
                "h-5 text-[10px]",
                result.warnings.escalation48h
                  ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                  : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
              )}
            >
              {result.warnings.escalation48h ? t("kitchenDispatch.triggered") : t("kitchenDispatch.clear")}
            </Badge>
          </div>
        </div>
        <Separator />
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
          <Button variant="outline" className="gap-1.5" asChild>
            <a href={`#${result.systemRecords.deliveryLedgerUpdate}`}>
              <BookOpen className="size-3.5" />
              {t("kitchenDispatch.viewDeliveryLedger")}
            </a>
          </Button>
          <Button variant="outline" className="gap-1.5" asChild>
            <a href={`#${result.requestId}`}>
              <FileText className="size-3.5" />
              {t("kitchenDispatch.openRequestDetails")}
            </a>
          </Button>
        </div>
      </SectionCard>
    </PageContainer>
  );
}
