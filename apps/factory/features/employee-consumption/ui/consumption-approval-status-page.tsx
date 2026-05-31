"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  LayoutDashboard,
  PackageCheck,
  Plus,
  ReceiptText,
  ShieldCheck,
  UserMinus,
} from "lucide-react";
import {
  Badge,
  Button,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  ApprovalStatusBadge,
  DataTableScroll,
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
import { useConsumptionResult } from "../application/use-consumption-result";
import { formatGrams, formatMoney } from "../domain/formatting";

export function ConsumptionApprovalStatusPage() {
  const { t } = useFactoryTranslation();
  const result = useConsumptionResult();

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
        title={t("Employee Consumption Approval Status", "حالة اعتماد استهلاك الموظفين")}
        description={t("Submitted employee consumption record and approval outcome.", "سجل استهلاك الموظفين المرسل ونتيجة الاعتماد.")}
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
              <a href="/dashboard/inventory/employee-consumption-record">
                <Plus className="size-3.5" />
                {t("Record Another Consumption", "تسجيل استهلاك آخر")}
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
            "No stock has been deducted yet. The General Manager must approve this record before FEFO deduction, StockMovement creation, and finance export.",
            "لم يتم خصم أي مخزون بعد. يجب أن يعتمد المدير العام هذا السجل قبل خصم FEFO وإنشاء حركة المخزون والدفع المالي.",
          )}
        />
      ) : null}

      {isApproved ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("Consumption approved", "تم اعتماد الاستهلاك")}
          description={t(
            "Stock was deducted via FEFO, StockMovement was created, TransferVoucher was generated, and the Financial Department push was triggered.",
            "تم خصم المخزون بواسطة FEFO، وإنشاء حركة المخزون، وتوليد سند التحويل، وتشغيل الدفع إلى الإدارة المالية.",
          )}
        />
      ) : null}

      {isRejected ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("Consumption rejected", "تم رفض الاستهلاك")}
          description={t("Stock is unchanged. Rejection reason is mandatory and shown below.", "المخزون لم يتغير. سبب الرفض إلزامي ويظهر أدناه.")}
        />
      ) : null}

      <SectionCard icon={UserMinus} title={t("Status Summary", "ملخص الحالة")}>
        <MetricGrid columns={3}>
          <Metric icon={FileText} label={t("Consumption record ID", "رقم سجل الاستهلاك")} value={result.recordId} />
          <Metric icon={StatusIcon} label={t("Status", "الحالة")} value={result.status} tone={visual.tone} />
          <Metric icon={UserMinus} label={t("Submitted by", "تم الإرسال بواسطة")} value={result.submittedBy} />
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
        title={t("Consumption Details", "تفاصيل الاستهلاك")}
        description={t("Date, employee/group, SKU lines, grams, classification, WAC cost, and notes.", "التاريخ والموظف/المجموعة وأصناف SKU والجرامات والتصنيف وتكلفة WAC والملاحظات.")}
        contentClassName="space-y-4"
      >
        <MetricGrid columns={3}>
          <Metric icon={Clock} label={t("Date", "التاريخ")} value={result.date} />
          <Metric icon={PackageCheck} label={t("Total quantity", "إجمالي الكمية")} value={formatGrams(result.totalQuantity)} />
          <Metric icon={ReceiptText} label={t("Estimated or final WAC cost", "تكلفة WAC التقديرية أو النهائية")} value={formatMoney(result.totalEstimatedCost)} />
        </MetricGrid>

        <div className="rounded-md border border-border">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-44 ps-4">{t("Employee / group", "الموظف / المجموعة")}</TableHead>
                  <TableHead className="min-w-44">{t("SKU", "الصنف")}</TableHead>
                  <TableHead className="min-w-36">{t("Quantity in grams", "الكمية بالجرام")}</TableHead>
                  <TableHead className="min-w-44">{t("Classification", "التصنيف")}</TableHead>
                  <TableHead className="min-w-36">{t("WAC cost", "تكلفة WAC")}</TableHead>
                  <TableHead className="min-w-52">{t("Notes", "ملاحظات")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.lines.map((line, index) => (
                  <TableRow key={`${line.employeeGroup}-${line.sku}-${index}`}>
                    <TableCell className="ps-4 text-sm font-medium">{line.employeeGroup}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{line.sku}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.quantityGrams)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="h-5 border-blue-500/30 bg-blue-500/10 text-[10px] text-blue-700 dark:text-blue-400">
                        {line.classification}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.wacCost)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{line.notes || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </div>
      </SectionCard>

      <OutcomeList
        title={t("System Outcome", "نتيجة النظام")}
        actions={
          <>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("Back to Employee Consumption", "العودة إلى استهلاك الموظفين")}
              </a>
            </Button>
            {isApproved ? (
              <Button variant="outline" className="w-full gap-1.5">
                <ReceiptText className="size-3.5" />
                {t("View TransferVoucher", "عرض سند التحويل")}
              </Button>
            ) : null}
            <Button className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory/employee-consumption-record">
                <Plus className="size-3.5" />
                {t("Record Another Consumption", "تسجيل استهلاك آخر")}
              </a>
            </Button>
          </>
        }
      >
        {isPending ? (
          <>
            <OutcomeRow icon={Clock} label={t("Waiting state", "حالة الانتظار")} value={t("Pending General Manager decision", "بانتظار قرار المدير العام")} />
            <OutcomeRow icon={ShieldCheck} label={t("GM approval required", "اعتماد المدير العام مطلوب")} value={t("Record cannot deduct stock before approval.", "لا يمكن للسجل خصم المخزون قبل الاعتماد.")} />
            <OutcomeRow icon={PackageCheck} label={t("No stock deducted yet", "لم يتم خصم المخزون بعد")} value={t("FEFO preview remains informational.", "تظل معاينة FEFO معلوماتية فقط.")} />
          </>
        ) : null}

        {isApproved ? (
          <>
            <OutcomeRow icon={PackageCheck} label={t("Stock deducted via FEFO", "تم خصم المخزون بواسطة FEFO")} value={result.lines.map((line) => line.fefoBatch).join(", ")} />
            <OutcomeRow icon={FileText} label={t("StockMovement created", "تم إنشاء حركة مخزون")} value={result.stockMovementId ?? "SM-EC-PENDING-LINK"} />
            <OutcomeRow icon={ReceiptText} label={t("TransferVoucher generated", "تم توليد سند التحويل")} value={result.transferVoucherId ?? "EC-TV-PENDING-LINK"} />
            <OutcomeRow icon={CheckCircle2} label={t("Financial Department push status", "حالة الدفع إلى الإدارة المالية")} value={result.financialPushStatus} />
          </>
        ) : null}

        {isRejected ? (
          <>
            <OutcomeRow icon={PackageCheck} label={t("Stock unchanged", "المخزون لم يتغير")} value={t("No FEFO deduction or StockMovement was created.", "لم يتم إنشاء خصم FEFO أو حركة مخزون.")} />
            <OutcomeRow icon={AlertCircle} label={t("Mandatory rejection reason", "سبب الرفض الإلزامي")} value={result.rejectionReason ?? t("Missing", "غير مسجل")} />
          </>
        ) : null}
      </OutcomeList>
    </PageContainer>
  );
}
