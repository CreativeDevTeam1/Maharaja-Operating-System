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
    [t("Waiting branch confirmation", "بانتظار تأكيد الفرع"), result.warnings.waitingBranchConfirmation, "warning"],
    [t("Partial dispatch", "صرف جزئي"), result.warnings.partialDispatch, "warning"],
    [t("Mismatch / discrepancy", "عدم تطابق / اختلاف"), result.warnings.mismatchDiscrepancy, "danger"],
  ];

  return (
    <PageContainer>
      <PageHeader
        icon={CheckCircle2}
        iconTone="success"
        title={t("Branch Dispatch Result", "نتيجة صرف الفرع")}
        description={t("Direct-distribution branch dispatch recorded and waiting for branch confirmation.", "تم تسجيل صرف التوزيع المباشر للفرع وبانتظار تأكيد الفرع.")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/branch-direct-distribution-queue">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Branch Queue", "العودة إلى قائمة الفروع")}
            </a>
          </Button>
        }
      />

      {result.warnings.waitingBranchConfirmation ? (
        <StatusBanner
          tone="info"
          icon={Clock}
          title={t("Waiting branch confirmation", "بانتظار تأكيد الفرع")}
          description={t(
            "The branch has not confirmed receipt yet. Received and discrepancy quantities remain pending.",
            "لم يؤكد الفرع الاستلام بعد. كميات الاستلام والاختلاف ما زالت معلقة.",
          )}
        />
      ) : null}

      {result.warnings.partialDispatch ? (
        <StatusBanner
          tone="warning"
          icon={AlertTriangle}
          title={t("Partial dispatch", "صرف جزئي")}
          description={t("Only part of the approved quantity was dispatched.", "تم صرف جزء فقط من الكمية المعتمدة.")}
        />
      ) : null}

      {result.warnings.mismatchDiscrepancy ? (
        <StatusBanner
          tone="danger"
          icon={FileWarning}
          title={t("Mismatch / discrepancy", "عدم تطابق / اختلاف")}
          description={t("Received quantity differs from dispatched quantity.", "الكمية المستلمة تختلف عن الكمية المصروفة.")}
        />
      ) : null}

      <SectionCard icon={Truck} title={t("Dispatch Result", "نتيجة الصرف")}>
        <MetricGrid columns={4}>
          <Metric icon={CheckCircle2} label={t("Status", "الحالة")} value={result.status} tone="success" />
          <Metric icon={PackageCheck} label={t("Branch request ID", "رقم طلب الفرع")} value={result.branchRequestId} />
          <Metric icon={PackageCheck} label={t("Branch name", "اسم الفرع")} value={result.branchName} />
          <Metric icon={PackageCheck} label={t("SKU", "الصنف")} value={result.sku} />
          <Metric icon={Truck} label={t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")} value={formatGrams(result.dispatchedQuantityGrams)} tone="info" />
          <Metric icon={PackageCheck} label={t("Dispatched by", "تم الصرف بواسطة")} value={result.dispatchedBy} />
          <Metric icon={Clock} label={t("Dispatched at", "وقت الصرف")} value={result.dispatchedAt} />
          <Metric icon={Truck} label={t("Package / courier note", "ملاحظة العبوات / الشحن")} value={`${result.packageCount} pkg / ${result.packageCourierNote}`} />
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={BookOpen}
        title={t("Delivery Tracking", "تتبع التسليم")}
        description={t("Branch receipt confirmation and discrepancy state.", "تأكيد استلام الفرع وحالة الاختلاف.")}
      >
        <MetricGrid columns={3}>
          <Metric icon={Clock} label={t("Branch confirmation status", "حالة تأكيد الفرع")} value={t(result.branchConfirmationStatus, "بانتظار التأكيد")} tone="warning" />
          <Metric icon={CheckCircle2} label={t("Received quantity", "الكمية المستلمة")} value={formatGrams(result.receivedQuantityGrams)} />
          <Metric icon={FileWarning} label={t("Discrepancy quantity", "كمية الاختلاف")} value={formatGrams(result.discrepancyQuantityGrams)} tone={result.discrepancyQuantityGrams ? "danger" : "default"} />
          <Metric icon={Truck} label={t("Delivery status", "حالة التسليم")} value={t(result.deliveryStatus, "بانتظار التأكيد")} tone="info" />
          <Metric icon={Clock} label={t("Last updated time", "آخر وقت تحديث")} value={result.lastUpdatedTime} />
        </MetricGrid>
      </SectionCard>

      <SectionCard icon={ReceiptText} title={t("System Records", "سجلات النظام")}>
        <div className="grid gap-2.5 md:grid-cols-2">
          <OutcomeRow icon={Truck} label={t("BranchDeliveryRecord created", "تم إنشاء سجل تسليم الفرع")} value={result.systemRecords.branchDeliveryRecord} />
          <OutcomeRow icon={PackageCheck} label={t("Request line status updated", "تم تحديث حالة سطر الطلب")} value={result.systemRecords.requestLineStatus} />
          <OutcomeRow icon={ReceiptText} label={t("TransferVoucher linked", "تم ربط سند التحويل")} value={result.systemRecords.transferVoucherLinked} />
          <OutcomeRow icon={Bell} label={t("Real-time tracking update sent", "تم إرسال تحديث تتبع فوري")} value={result.systemRecords.realtimeTrackingUpdate} />
        </div>
      </SectionCard>

      <SectionCard icon={PackageCheck} title={t("Primary Actions", "الإجراءات الأساسية")} contentClassName="space-y-2">
        <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
          <a href="/dashboard/inventory/branch-direct-distribution-queue">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t("Back to Branch Queue", "العودة إلى قائمة الفروع")}
          </a>
        </Button>
        <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
          <a href={`#${result.systemRecords.branchDeliveryRecord}`}>
            <BookOpen className="size-3.5" />
            {t("View Delivery Record", "عرض سجل التسليم")}
          </a>
        </Button>
        <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
          <a href={`#${result.systemRecords.transferVoucherLinked}`}>
            <ReceiptText className="size-3.5" />
            {t("View TransferVoucher", "عرض سند التحويل")}
          </a>
        </Button>
        <Button variant="destructive" className="w-full justify-start gap-1.5" disabled={!result.warnings.mismatchDiscrepancy}>
          <FileWarning className="size-3.5" />
          {t("Open Discrepancy", "فتح اختلاف")}
        </Button>

        <Separator className="my-3" />

        <div className="rounded-md border border-border/60 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Warnings", "التحذيرات")}</p>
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
                  {active ? t("Triggered", "تم التفعيل") : t("Clear", "سليم")}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>
    </PageContainer>
  );
}
