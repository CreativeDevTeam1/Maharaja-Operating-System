"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  FileWarning,
  PackageCheck,
  ReceiptText,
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
import { useBranchDispatchResult } from "../application/use-branch-dispatch-result";
import { formatGrams } from "../domain/formatting";

export function BranchDispatchResultPage() {
  const { t } = useFactoryTranslation();
  const result = useBranchDispatchResult();

  const warningRows: Array<[string, boolean, "warning" | "danger"]> = [
    [t("branchDistribution.waitingBranchConfirmation"), result.warnings.waitingBranchConfirmation, "warning"],
    [t("branchDistribution.partialDispatch"), result.warnings.partialDispatch, "warning"],
    [t("branchDistribution.mismatchDiscrepancy"), result.warnings.mismatchDiscrepancy, "danger"],
  ];

  return (
    <PageContainer>
      <PageHeader
        icon={CheckCircle2}
        iconTone="success"
        title={t("branchDistribution.branchDispatchResult")}
        description={t("branchDistribution.directDistributionBranchDispatchRecordedAnd")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/branch-direct-distribution-queue">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("branchDistribution.backToBranchQueue")}
            </a>
          </Button>
        }
      />

      {result.warnings.waitingBranchConfirmation ? (
        <StatusBanner
          tone="info"
          icon={Clock}
          title={t("branchDistribution.waitingBranchConfirmation")}
          description={t("branchDistribution.theBranchHasNotConfirmedReceipt")}
        />
      ) : null}

      {result.warnings.partialDispatch ? (
        <StatusBanner
          tone="warning"
          icon={AlertTriangle}
          title={t("branchDistribution.partialDispatch")}
          description={t("branchDistribution.onlyPartOfTheApprovedQuantity")}
        />
      ) : null}

      {result.warnings.mismatchDiscrepancy ? (
        <StatusBanner
          tone="danger"
          icon={FileWarning}
          title={t("branchDistribution.mismatchDiscrepancy")}
          description={t("branchDistribution.receivedQuantityDiffersFromDispatchedQuantity")}
        />
      ) : null}

      <SectionCard icon={Truck} title={t("branchDistribution.dispatchResult")}>
        <MetricGrid columns={4}>
          <Metric icon={CheckCircle2} label={t("branchDistribution.status")} value={result.status} tone="success" />
          <Metric icon={PackageCheck} label={t("branchDistribution.branchRequestId")} value={result.branchRequestId} />
          <Metric icon={PackageCheck} label={t("branchDistribution.branchName")} value={result.branchName} />
          <Metric icon={PackageCheck} label={t("branchDistribution.sku")} value={result.sku} />
          <Metric icon={Truck} label={t("branchDistribution.dispatchedQuantityInGrams")} value={formatGrams(result.dispatchedQuantityGrams)} tone="info" />
          <Metric icon={PackageCheck} label={t("branchDistribution.dispatchedBy")} value={result.dispatchedBy} />
          <Metric icon={Clock} label={t("branchDistribution.dispatchedAt")} value={result.dispatchedAt} />
          <Metric icon={Truck} label={t("branchDistribution.packageCourierNote")} value={`${result.packageCount} pkg / ${result.packageCourierNote}`} />
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={BookOpen}
        title={t("branchDistribution.deliveryTracking")}
        description={t("branchDistribution.branchReceiptConfirmationAndDiscrepancyState")}
      >
        <MetricGrid columns={3}>
          <Metric icon={Clock} label={t("branchDistribution.branchConfirmationStatus")} value={t(result.branchConfirmationStatus, "بانتظار التأكيد")} tone="warning" />
          <Metric icon={CheckCircle2} label={t("branchDistribution.receivedQuantity")} value={formatGrams(result.receivedQuantityGrams)} />
          <Metric icon={FileWarning} label={t("branchDistribution.discrepancyQuantity")} value={formatGrams(result.discrepancyQuantityGrams)} tone={result.discrepancyQuantityGrams ? "danger" : "default"} />
          <Metric icon={Truck} label={t("branchDistribution.deliveryStatus")} value={t(result.deliveryStatus, "بانتظار التأكيد")} tone="info" />
          <Metric icon={Clock} label={t("branchDistribution.lastUpdatedTime")} value={result.lastUpdatedTime} />
        </MetricGrid>
      </SectionCard>

      <SectionCard icon={ReceiptText} title={t("branchDistribution.systemRecords")}>
        <div className="grid gap-2.5 md:grid-cols-2">
          <OutcomeRow icon={Truck} label={t("branchDistribution.branchdeliveryrecordCreated")} value={result.systemRecords.branchDeliveryRecord} />
          <OutcomeRow icon={PackageCheck} label={t("branchDistribution.requestLineStatusUpdated")} value={result.systemRecords.requestLineStatus} />
          <OutcomeRow icon={ReceiptText} label={t("branchDistribution.transfervoucherLinked")} value={result.systemRecords.transferVoucherLinked} />
          <OutcomeRow icon={Bell} label={t("branchDistribution.realTimeTrackingUpdateSent")} value={result.systemRecords.realtimeTrackingUpdate} />
        </div>
      </SectionCard>

      <SectionCard icon={PackageCheck} title={t("branchDistribution.primaryActions")} contentClassName="space-y-2">
        <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
          <a href="/dashboard/inventory/branch-direct-distribution-queue">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t("branchDistribution.backToBranchQueue")}
          </a>
        </Button>
        <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
          <a href={`#${result.systemRecords.branchDeliveryRecord}`}>
            <BookOpen className="size-3.5" />
            {t("branchDistribution.viewDeliveryRecord")}
          </a>
        </Button>
        <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
          <a href={`#${result.systemRecords.transferVoucherLinked}`}>
            <ReceiptText className="size-3.5" />
            {t("branchDistribution.viewTransfervoucher")}
          </a>
        </Button>
        <Button variant="destructive" className="w-full justify-start gap-1.5" disabled={!result.warnings.mismatchDiscrepancy}>
          <FileWarning className="size-3.5" />
          {t("branchDistribution.openDiscrepancy")}
        </Button>

        <Separator className="my-3" />

        <div className="rounded-md border border-border/60 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("branchDistribution.warnings")}</p>
          <div className="mt-3 space-y-2">
            {warningRows.map(([label, active, tone]) => (
              <div key={label} className="flex items-center justify-between gap-2">
                <span className="text-xs text-foreground">{label}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 text-[10px]",
                    active && tone === "danger" && "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
                    active && tone === "warning" && "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
                    !active && "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                  )}
                >
                  {active ? t("branchDistribution.triggered") : t("branchDistribution.clear")}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>
    </PageContainer>
  );
}
