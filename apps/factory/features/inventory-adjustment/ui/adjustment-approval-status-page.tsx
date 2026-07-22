"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  PackageCheck,
  Plus,
  ReceiptText,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Button, DetailsPopoverGrid, DetailsPopoverItem, Separator, ViewDetailsPopover } from "@maharaja/ui";
import { ProtectedRoute } from "@maharaja/auth";
import {
  ApprovalStatusBadge,
  Metric,
  MetricGrid,
  OutcomeList,
  OutcomeRow,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
  approvalStateVisual,
} from "@/components";
import type { ApprovalState } from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useAdjustmentResult } from "../application/use-adjustment-result";
import { formatGrams, formatMoney } from "../domain/formatting";

export function AdjustmentApprovalStatusPage() {
  const { t, dir, isRtl } = useFactoryTranslation();
  const result = useAdjustmentResult();

  const state: ApprovalState =
    result.status === "Approved" ? "approved" : result.status === "Rejected" ? "rejected" : "pending";
  const visual = approvalStateVisual(state);
  const StatusIcon = visual.icon;

  const isPending = state === "pending";
  const isApproved = state === "approved";
  const isRejected = state === "rejected";

  return (
    <ProtectedRoute check={{ allOf: ["adjustments.submit"] }}>
    <PageContainer>
      <PageHeader
        icon={StatusIcon}
        iconTone={visual.iconTone}
        title={t("inventoryAdjustment.inventoryAdjustmentApprovalStatus")}
        description={t("inventoryAdjustment.submittedInventoryAdjustmentAndGeneralManager")}
        badges={<ApprovalStatusBadge state={state}>{t(`Status: ${result.status}`, `الحالة: ${result.status}`)}</ApprovalStatusBadge>}
        actions={
          <Button size="sm" asChild>
            <a href="/dashboard/inventory/inventory-adjustment">
              <Plus className="size-3.5" />
              {t("inventoryAdjustment.createAnotherAdjustment")}
            </a>
          </Button>
        }
      />

      {isPending ? (
        <StatusBanner
          tone="warning"
          icon={Clock}
          title={t("inventoryAdjustment.waitingForGmApproval")}
          description={t("inventoryAdjustment.stockIsUnchangedTheGeneralManager")}
        />
      ) : null}

      {isApproved ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("inventoryAdjustment.adjustmentApproved")}
          description={t("inventoryAdjustment.stockWasDeductedWacCostImpact")}
        />
      ) : null}

      {isRejected ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("inventoryAdjustment.adjustmentRejected")}
          description={t("inventoryAdjustment.stockIsUnchangedTheMandatoryRejection")}
        />
      ) : null}

      <SectionCard icon={SlidersHorizontal} title={t("inventoryAdjustment.statusSummary")}>
        <MetricGrid columns={3}>
          <Metric icon={FileText} label={t("inventoryAdjustment.adjustmentId")} value={result.adjustmentId} />
          <Metric icon={StatusIcon} label={t("inventoryAdjustment.status")} value={result.status} tone={visual.tone} />
          <Metric icon={SlidersHorizontal} label={t("inventoryAdjustment.submittedBy")} value={result.submittedBy} />
          <Metric icon={Clock} label={t("inventoryAdjustment.submittedAt")} value={result.submittedAt} />
          <Metric icon={ShieldCheck} label={t("inventoryAdjustment.approvedRejectedBy")} value={result.decidedBy ?? t("inventoryAdjustment.waiting")} tone={isPending ? "warning" : "default"} />
          <Metric icon={Clock} label={t("inventoryAdjustment.decisionTime")} value={result.decisionTime ?? t("inventoryAdjustment.notDecided")} tone={isPending ? "warning" : "default"} />
        </MetricGrid>

        {isRejected ? (
          <>
            <Separator className="my-4" />
            <OutcomeRow icon={AlertCircle} label={t("inventoryAdjustment.rejectionReason")} value={result.rejectionReason ?? t("inventoryAdjustment.missingMandatoryRejectionReason")} />
          </>
        ) : null}
      </SectionCard>

      <SectionCard
        icon={PackageCheck}
        title={t("inventoryAdjustment.adjustmentDetails")}
        description={t("inventoryAdjustment.locationSkuBatchGramsReasonEvidence")}
        contentClassName="space-y-4"
      >
        <MetricGrid columns={3}>
          <Metric icon={PackageCheck} label={t("inventoryAdjustment.location")} value={result.location} />
          <Metric icon={PackageCheck} label={t("inventoryAdjustment.sku")} value={result.sku} />
          <Metric icon={PackageCheck} label={t("inventoryAdjustment.batch")} value={result.batchId ?? t("inventoryAdjustment.noBatchSelected")} />
          <Metric icon={PackageCheck} label={t("inventoryAdjustment.quantityInGrams")} value={formatGrams(result.quantityGrams)} />
          <Metric icon={SlidersHorizontal} label={t("inventoryAdjustment.reasonCode")} value={result.reasonCode} tone={result.reasonCode === "THEFT" ? "danger" : "default"} />
          <Metric icon={FileUp} label={t("inventoryAdjustment.evidenceAttachment")} value={result.evidenceAttachment || t("inventoryAdjustment.missing")} />
          <Metric icon={ReceiptText} label={t("inventoryAdjustment.currentWac")} value={formatMoney(result.currentWac, 4)} />
          <Metric icon={ReceiptText} label={t("inventoryAdjustment.batchSpecificCost")} value={result.batchCost === null ? t("inventoryAdjustment.usingWac") : formatMoney(result.batchCost, 4)} />
          <Metric icon={ReceiptText} label={t("inventoryAdjustment.estimatedCostImpact")} value={formatMoney(result.estimatedCostImpact)} />
        </MetricGrid>

        <OutcomeRow icon={FileText} label={t("inventoryAdjustment.notes")} value={result.notes || "-"} />
      </SectionCard>

      <OutcomeList
        title={t("inventoryAdjustment.systemOutcome")}
        actions={
          <>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5" />
                {t("inventoryAdjustment.backToAdjustments")}
              </a>
            </Button>
            {isApproved ? (
              <ViewDetailsPopover
                trigger={<Button variant="outline" className="w-full gap-1.5"><ReceiptText className="size-3.5" />{t("inventoryAdjustment.viewTransfervoucher")}</Button>}
                title={t("Transfer voucher details", "تفاصيل سند التحويل")}
                description={result.transferVoucherId ?? result.adjustmentId}
                closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                align={isRtl ? "start" : "end"}
                dir={dir}
              >
                <DetailsPopoverGrid>
                  <DetailsPopoverItem wide label={t("Transfer voucher", "سند التحويل")} value={<bdi>{result.transferVoucherId ?? t("Not available", "غير متاح")}</bdi>} valueClassName="font-mono text-xs" />
                  <DetailsPopoverItem label={t("inventoryAdjustment.adjustmentId")} value={<bdi>{result.adjustmentId}</bdi>} valueClassName="font-mono text-xs" />
                  <DetailsPopoverItem label={t("inventoryAdjustment.status")} value={result.status} />
                  <DetailsPopoverItem label={t("inventoryAdjustment.quantityInGrams")} value={formatGrams(result.quantityGrams)} valueClassName="font-mono tabular-nums" />
                  <DetailsPopoverItem label={t("Financial push status", "حالة الإرسال المالي")} value={result.financialPushStatus} />
                  <DetailsPopoverItem label={t("inventoryAdjustment.estimatedCostImpact")} value={formatMoney(result.estimatedCostImpact)} valueClassName="font-mono tabular-nums" />
                </DetailsPopoverGrid>
              </ViewDetailsPopover>
            ) : null}
            <ViewDetailsPopover
              trigger={<Button variant="outline" className="w-full gap-1.5"><FileUp className="size-3.5" />{t("inventoryAdjustment.viewEvidence")}</Button>}
              title={t("Evidence details", "تفاصيل الدليل")}
              description={result.adjustmentId}
              closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
              align={isRtl ? "start" : "end"}
              dir={dir}
            >
              <DetailsPopoverGrid>
                <DetailsPopoverItem wide label={t("inventoryAdjustment.evidenceAttachment")} value={result.evidenceAttachment || t("Not provided", "غير مقدم")} />
                <DetailsPopoverItem label={t("inventoryAdjustment.reasonCode")} value={result.reasonCode} />
                <DetailsPopoverItem label={t("inventoryAdjustment.sku")} value={result.sku} />
                <DetailsPopoverItem label={t("inventoryAdjustment.batch")} value={result.batchId ?? t("inventoryAdjustment.noBatchSelected")} />
                <DetailsPopoverItem wide label={t("inventoryAdjustment.notes")} value={result.notes || t("Not available", "غير متاح")} />
              </DetailsPopoverGrid>
            </ViewDetailsPopover>
            <Button className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory/inventory-adjustment">
                <Plus className="size-3.5" />
                {t("inventoryAdjustment.createAnotherAdjustment")}
              </a>
            </Button>
          </>
        }
      >
        {isPending ? (
          <>
            <OutcomeRow icon={Clock} label={t("inventoryAdjustment.waitingState")} value={t("inventoryAdjustment.pendingGeneralManagerDecision")} />
            <OutcomeRow icon={PackageCheck} label={t("inventoryAdjustment.stockIsUnchanged")} value={t("inventoryAdjustment.noDeductionIsPostedWhilePending")} />
            <OutcomeRow icon={ShieldCheck} label={t("inventoryAdjustment.gmApprovalRequired")} value={t("inventoryAdjustment.approvalIsRequiredBeforeStockAnd")} />
          </>
        ) : null}

        {isApproved ? (
          <>
            <OutcomeRow icon={PackageCheck} label={t("inventoryAdjustment.stockDeducted")} value={`${result.sku} / ${formatGrams(result.quantityGrams)}`} />
            <OutcomeRow icon={ReceiptText} label={t("inventoryAdjustment.wacCostImpactApplied")} value={formatMoney(result.estimatedCostImpact)} />
            <OutcomeRow icon={FileText} label={t("inventoryAdjustment.stockmovementType")} value={result.stockMovementType} />
            <OutcomeRow icon={ReceiptText} label={t("inventoryAdjustment.transfervoucherGenerated")} value={result.transferVoucherId ?? "ADJ-TV-PENDING-LINK"} />
            <OutcomeRow icon={CheckCircle2} label={t("inventoryAdjustment.financialDepartmentPushStatus")} value={result.financialPushStatus} />
            <OutcomeRow icon={ShieldCheck} label={t("inventoryAdjustment.auditlogCreated")} value={result.auditLogId ?? "AUD-ADJ-PENDING-LINK"} />
          </>
        ) : null}

        {isRejected ? (
          <>
            <OutcomeRow icon={PackageCheck} label={t("inventoryAdjustment.stockUnchanged")} value={t("inventoryAdjustment.noDeductionStockmovementTransfervoucherOrFinance")} />
            <OutcomeRow icon={AlertCircle} label={t("inventoryAdjustment.mandatoryRejectionReason")} value={result.rejectionReason ?? t("inventoryAdjustment.missing_2")} />
          </>
        ) : null}
      </OutcomeList>
    </PageContainer>
    </ProtectedRoute>
  );
}
