"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  LayoutDashboard,
  PackageCheck,
  Plus,
  ReceiptText,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Button, Separator } from "@maharaja/ui";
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
  const { t } = useFactoryTranslation();
  const result = useAdjustmentResult();

  const state: ApprovalState =
    result.status === "Approved" ? "approved" : result.status === "Rejected" ? "rejected" : "pending";
  const visual = approvalStateVisual(state);
  const StatusIcon = visual.icon;

  const isPending = state === "pending";
  const isApproved = state === "approved";
  const isRejected = state === "rejected";

  return (
    <PageContainer>
      <PageHeader
        icon={StatusIcon}
        iconTone={visual.iconTone}
        title={t("Inventory Adjustment Approval Status", "حالة اعتماد تسوية المخزون")}
        description={t("Submitted inventory adjustment and General Manager approval outcome.", "تسوية المخزون المرسلة ونتيجة اعتماد المدير العام.")}
        badges={<ApprovalStatusBadge state={state}>{t(`Status: ${result.status}`, `الحالة: ${result.status}`)}</ApprovalStatusBadge>}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard">
                <LayoutDashboard className="size-3.5" />
                {t("Back to Dashboard", "العودة إلى لوحة التحكم")}
              </a>
            </Button>
            <Button size="sm" asChild>
              <a href="/dashboard/inventory/inventory-adjustment">
                <Plus className="size-3.5" />
                {t("Create Another Adjustment", "إنشاء تسوية أخرى")}
              </a>
            </Button>
          </>
        }
      />

      {isPending ? (
        <StatusBanner
          tone="warning"
          icon={Clock}
          title={t("Waiting for GM approval", "بانتظار اعتماد المدير العام")}
          description={t(
            "Stock is unchanged. The General Manager must approve before stock deduction, cost impact, StockMovement, TransferVoucher, finance export, and AuditLog creation.",
            "المخزون لم يتغير. يجب أن يعتمد المدير العام قبل خصم المخزون وتطبيق أثر التكلفة وإنشاء حركة المخزون وسند التحويل والدفع المالي وسجل التدقيق.",
          )}
        />
      ) : null}

      {isApproved ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("Adjustment approved", "تم اعتماد التسوية")}
          description={t(
            "Stock was deducted, WAC/cost impact was applied, StockMovement type ADJUSTMENT was created, TransferVoucher was generated, finance export was triggered, and AuditLog was created.",
            "تم خصم المخزون وتطبيق أثر WAC/التكلفة وإنشاء حركة مخزون من نوع ADJUSTMENT وتوليد سند التحويل وتشغيل الدفع المالي وإنشاء سجل التدقيق.",
          )}
        />
      ) : null}

      {isRejected ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("Adjustment rejected", "تم رفض التسوية")}
          description={t("Stock is unchanged. The mandatory rejection reason is shown below.", "المخزون لم يتغير. سبب الرفض الإلزامي ظاهر أدناه.")}
        />
      ) : null}

      <SectionCard icon={SlidersHorizontal} title={t("Status Summary", "ملخص الحالة")}>
        <MetricGrid columns={3}>
          <Metric icon={FileText} label={t("Adjustment ID", "رقم التسوية")} value={result.adjustmentId} />
          <Metric icon={StatusIcon} label={t("Status", "الحالة")} value={result.status} tone={visual.tone} />
          <Metric icon={SlidersHorizontal} label={t("Submitted by", "تم الإرسال بواسطة")} value={result.submittedBy} />
          <Metric icon={Clock} label={t("Submitted at", "وقت الإرسال")} value={result.submittedAt} />
          <Metric icon={ShieldCheck} label={t("Approved/rejected by", "اعتمد/رفض بواسطة")} value={result.decidedBy ?? t("Waiting", "بانتظار")} tone={isPending ? "warning" : "default"} />
          <Metric icon={Clock} label={t("Decision time", "وقت القرار")} value={result.decisionTime ?? t("Not decided", "لم يتم القرار")} tone={isPending ? "warning" : "default"} />
        </MetricGrid>

        {isRejected ? (
          <>
            <Separator className="my-4" />
            <OutcomeRow icon={AlertCircle} label={t("Rejection reason", "سبب الرفض")} value={result.rejectionReason ?? t("Missing mandatory rejection reason", "سبب الرفض الإلزامي غير مسجل")} />
          </>
        ) : null}
      </SectionCard>

      <SectionCard
        icon={PackageCheck}
        title={t("Adjustment Details", "تفاصيل التسوية")}
        description={t("Location, SKU, batch, grams, reason, evidence, and notes submitted for review.", "الموقع والصنف والدفعة والجرامات والسبب والدليل والملاحظات المرسلة للمراجعة.")}
        contentClassName="space-y-4"
      >
        <MetricGrid columns={3}>
          <Metric icon={PackageCheck} label={t("Location", "الموقع")} value={result.location} />
          <Metric icon={PackageCheck} label={t("SKU", "الصنف")} value={result.sku} />
          <Metric icon={PackageCheck} label={t("Batch", "الدفعة")} value={result.batchId ?? t("No batch selected", "بدون دفعة محددة")} />
          <Metric icon={PackageCheck} label={t("Quantity in grams", "الكمية بالجرام")} value={formatGrams(result.quantityGrams)} />
          <Metric icon={SlidersHorizontal} label={t("Reason code", "كود السبب")} value={result.reasonCode} tone={result.reasonCode === "THEFT" ? "danger" : "default"} />
          <Metric icon={FileUp} label={t("Evidence attachment", "مرفق الدليل")} value={result.evidenceAttachment || t("Missing", "غير مرفق")} />
          <Metric icon={ReceiptText} label={t("Current WAC", "WAC الحالي")} value={formatMoney(result.currentWac)} />
          <Metric icon={ReceiptText} label={t("Batch-specific cost", "تكلفة الدفعة المحددة")} value={result.batchCost === null ? t("Using WAC", "استخدام WAC") : formatMoney(result.batchCost)} />
          <Metric icon={ReceiptText} label={t("Estimated cost impact", "أثر التكلفة التقديري")} value={formatMoney(result.estimatedCostImpact)} />
        </MetricGrid>

        <OutcomeRow icon={FileText} label={t("Notes", "ملاحظات")} value={result.notes || "-"} />
      </SectionCard>

      <OutcomeList
        title={t("System Outcome", "نتيجة النظام")}
        actions={
          <>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("Back to Adjustments", "العودة إلى التسويات")}
              </a>
            </Button>
            {isApproved ? (
              <Button variant="outline" className="w-full gap-1.5">
                <ReceiptText className="size-3.5" />
                {t("View TransferVoucher", "عرض سند التحويل")}
              </Button>
            ) : null}
            <Button variant="outline" className="w-full gap-1.5">
              <FileUp className="size-3.5" />
              {t("View Evidence", "عرض الدليل")}
            </Button>
            <Button className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory/inventory-adjustment">
                <Plus className="size-3.5" />
                {t("Create Another Adjustment", "إنشاء تسوية أخرى")}
              </a>
            </Button>
          </>
        }
      >
        {isPending ? (
          <>
            <OutcomeRow icon={Clock} label={t("Waiting state", "حالة الانتظار")} value={t("Pending General Manager decision", "بانتظار قرار المدير العام")} />
            <OutcomeRow icon={PackageCheck} label={t("Stock is unchanged", "المخزون لم يتغير")} value={t("No deduction is posted while pending.", "لا يتم ترحيل أي خصم أثناء الانتظار.")} />
            <OutcomeRow icon={ShieldCheck} label={t("GM approval required", "اعتماد المدير العام مطلوب")} value={t("Approval is required before stock and cost effects are applied.", "الاعتماد مطلوب قبل تطبيق أثر المخزون والتكلفة.")} />
          </>
        ) : null}

        {isApproved ? (
          <>
            <OutcomeRow icon={PackageCheck} label={t("Stock deducted", "تم خصم المخزون")} value={`${result.sku} / ${formatGrams(result.quantityGrams)}`} />
            <OutcomeRow icon={ReceiptText} label={t("WAC/cost impact applied", "تم تطبيق أثر WAC/التكلفة")} value={formatMoney(result.estimatedCostImpact)} />
            <OutcomeRow icon={FileText} label={t("StockMovement type", "نوع حركة المخزون")} value={result.stockMovementType} />
            <OutcomeRow icon={ReceiptText} label={t("TransferVoucher generated", "تم توليد سند التحويل")} value={result.transferVoucherId ?? "ADJ-TV-PENDING-LINK"} />
            <OutcomeRow icon={CheckCircle2} label={t("Financial Department push status", "حالة الدفع إلى الإدارة المالية")} value={result.financialPushStatus} />
            <OutcomeRow icon={ShieldCheck} label={t("AuditLog created", "تم إنشاء سجل التدقيق")} value={result.auditLogId ?? "AUD-ADJ-PENDING-LINK"} />
          </>
        ) : null}

        {isRejected ? (
          <>
            <OutcomeRow icon={PackageCheck} label={t("Stock unchanged", "المخزون لم يتغير")} value={t("No deduction, StockMovement, TransferVoucher, or finance export was created.", "لم يتم إنشاء خصم أو حركة مخزون أو سند تحويل أو دفع مالي.")} />
            <OutcomeRow icon={AlertCircle} label={t("Mandatory rejection reason", "سبب الرفض الإلزامي")} value={result.rejectionReason ?? t("Missing", "غير مسجل")} />
          </>
        ) : null}
      </OutcomeList>
    </PageContainer>
  );
}
