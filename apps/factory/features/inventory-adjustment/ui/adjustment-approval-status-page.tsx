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
  XCircle,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Separator,
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useAdjustmentResult } from "../application/use-adjustment-result";
import { formatGrams, formatMoney } from "../domain/formatting";
import { Metric, OutcomeRow } from "../../../components/data-display";

export function AdjustmentApprovalStatusPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const result = useAdjustmentResult();

  const isPending = result.status === "Pending GM Approval";
  const isApproved = result.status === "Approved";
  const isRejected = result.status === "Rejected";
  const StatusIcon = isApproved ? CheckCircle2 : isRejected ? XCircle : Clock;
  const statusTone = isApproved ? "success" : isRejected ? "danger" : "warning";

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
              isApproved && "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
              isPending && "bg-yellow-500/10 text-yellow-700 ring-yellow-500/20 dark:text-yellow-400",
              isRejected && "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400",
            )}
          >
            <StatusIcon className="size-5" />
          </div>
          <div>
            <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Inventory Adjustment Approval Status", "حالة اعتماد تسوية المخزون")}</h1>
              <Badge
                variant="outline"
                className={cn(
                  "border-current/30 bg-current/10",
                  isApproved && "text-green-700 dark:text-green-400",
                  isPending && "text-yellow-700 dark:text-yellow-400",
                  isRejected && "text-red-700 dark:text-red-400",
                )}
              >
                {t(`Status: ${result.status}`, `الحالة: ${result.status}`)}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Submitted inventory adjustment and General Manager approval outcome.", "تسوية المخزون المرسلة ونتيجة اعتماد المدير العام.")}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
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
        </div>
      </div>

      {isPending ? (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <Clock className="size-4" />
          <AlertTitle>{t("Waiting for GM approval", "بانتظار اعتماد المدير العام")}</AlertTitle>
          <AlertDescription>
            {t(
              "Stock is unchanged. The General Manager must approve before stock deduction, cost impact, StockMovement, TransferVoucher, finance export, and AuditLog creation.",
              "المخزون لم يتغير. يجب أن يعتمد المدير العام قبل خصم المخزون وتطبيق أثر التكلفة وإنشاء حركة المخزون وسند التحويل والدفع المالي وسجل التدقيق.",
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      {isApproved ? (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Adjustment approved", "تم اعتماد التسوية")}</AlertTitle>
          <AlertDescription>
            {t(
              "Stock was deducted, WAC/cost impact was applied, StockMovement type ADJUSTMENT was created, TransferVoucher was generated, finance export was triggered, and AuditLog was created.",
              "تم خصم المخزون وتطبيق أثر WAC/التكلفة وإنشاء حركة مخزون من نوع ADJUSTMENT وتوليد سند التحويل وتشغيل الدفع المالي وإنشاء سجل التدقيق.",
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      {isRejected ? (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Adjustment rejected", "تم رفض التسوية")}</AlertTitle>
          <AlertDescription>{t("Stock is unchanged. The mandatory rejection reason is shown below.", "المخزون لم يتغير. سبب الرفض الإلزامي ظاهر أدناه.")}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-4">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <SlidersHorizontal className="size-4 text-muted-foreground" />
                {t("Status Summary", "ملخص الحالة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric icon={FileText} label={t("Adjustment ID", "رقم التسوية")} value={result.adjustmentId} />
                <Metric icon={StatusIcon} label={t("Status", "الحالة")} value={result.status} tone={statusTone} />
                <Metric icon={SlidersHorizontal} label={t("Submitted by", "تم الإرسال بواسطة")} value={result.submittedBy} />
                <Metric icon={Clock} label={t("Submitted at", "وقت الإرسال")} value={result.submittedAt} />
                <Metric icon={ShieldCheck} label={t("Approved/rejected by", "اعتمد/رفض بواسطة")} value={result.decidedBy ?? t("Waiting", "بانتظار")} tone={isPending ? "warning" : "default"} />
                <Metric icon={Clock} label={t("Decision time", "وقت القرار")} value={result.decisionTime ?? t("Not decided", "لم يتم القرار")} tone={isPending ? "warning" : "default"} />
              </div>

              {isRejected ? (
                <>
                  <Separator className="my-4" />
                  <OutcomeRow icon={AlertCircle} label={t("Rejection reason", "سبب الرفض")} value={result.rejectionReason ?? t("Missing mandatory rejection reason", "سبب الرفض الإلزامي غير مسجل")} />
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageCheck className="size-4 text-muted-foreground" />
                {t("Adjustment Details", "تفاصيل التسوية")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Location, SKU, batch, grams, reason, evidence, and notes submitted for review.", "الموقع والصنف والدفعة والجرامات والسبب والدليل والملاحظات المرسلة للمراجعة.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric icon={PackageCheck} label={t("Location", "الموقع")} value={result.location} />
                <Metric icon={PackageCheck} label={t("SKU", "الصنف")} value={result.sku} />
                <Metric icon={PackageCheck} label={t("Batch", "الدفعة")} value={result.batchId ?? t("No batch selected", "بدون دفعة محددة")} />
                <Metric icon={PackageCheck} label={t("Quantity in grams", "الكمية بالجرام")} value={formatGrams(result.quantityGrams)} />
                <Metric icon={SlidersHorizontal} label={t("Reason code", "كود السبب")} value={result.reasonCode} tone={result.reasonCode === "THEFT" ? "danger" : "default"} />
                <Metric icon={FileUp} label={t("Evidence attachment", "مرفق الدليل")} value={result.evidenceAttachment || t("Missing", "غير مرفق")} />
                <Metric icon={ReceiptText} label={t("Current WAC", "WAC الحالي")} value={formatMoney(result.currentWac)} />
                <Metric icon={ReceiptText} label={t("Batch-specific cost", "تكلفة الدفعة المحددة")} value={result.batchCost === null ? t("Using WAC", "استخدام WAC") : formatMoney(result.batchCost)} />
                <Metric icon={ReceiptText} label={t("Estimated cost impact", "أثر التكلفة التقديري")} value={formatMoney(result.estimatedCostImpact)} />
              </div>

              <OutcomeRow icon={FileText} label={t("Notes", "ملاحظات")} value={result.notes || "-"} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="size-4 text-muted-foreground" />
                {t("System Outcome", "نتيجة النظام")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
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

              <Separator className="my-3" />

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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
