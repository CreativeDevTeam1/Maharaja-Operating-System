"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  PackageCheck,
  Plus,
  ReceiptText,
  ShieldCheck,
  UserMinus,
} from "lucide-react";
import {
  Badge,
  Button,
  DetailsDialogGrid,
  DetailsDialogItem,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { ProtectedRoute } from "@maharaja/auth";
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
import { formatDateTime, shortId, toneBadge, useFactoryTranslation } from "../../../lib";
import { useConsumptionResult } from "../application/use-consumption-result";
import { formatGrams, formatMoney } from "../domain/formatting";

export function ConsumptionApprovalStatusPage() {
  const { t, dir } = useFactoryTranslation();
  const result = useConsumptionResult();

  if (!result) {
    return (
      <PageContainer>
        <StatusBanner
          tone="info"
          title={t("No consumption record submitted yet", "لم يتم إرسال سجل استهلاك بعد")}
          description={t(
            "Submit an employee consumption record to see its approval status here.",
            "أرسل سجل استهلاك موظفين لعرض حالة اعتماده هنا.",
          )}
        />
      </PageContainer>
    );
  }

  const state: ApprovalState =
    result.status === "Approved" ? "approved" : result.status === "Rejected" ? "rejected" : "pending";
  const visual = approvalStateVisual(state);
  const StatusIcon = visual.icon;

  const isPending = state === "pending";
  const isApproved = state === "approved";
  const isRejected = state === "rejected";

  return (
    <ProtectedRoute check={{ allOf: ["employee_consumption.read"] }}>
    <PageContainer>
      <PageHeader
        icon={StatusIcon}
        iconTone={visual.iconTone}
        title={t("employeeConsumption.employeeConsumptionApprovalStatus")}
        description={t("employeeConsumption.submittedEmployeeConsumptionRecordAndApproval")}
        badges={<ApprovalStatusBadge state={state}>{t(`Status: ${result.status}`, `الحالة: ${result.status}`)}</ApprovalStatusBadge>}
        actions={
          <Button size="sm" asChild>
            <a href="/dashboard/inventory/employee-consumption-record">
              <Plus className="size-3.5" />
              {t("employeeConsumption.recordAnotherConsumption")}
            </a>
          </Button>
        }
      />

      {isPending ? (
        <StatusBanner
          tone="warning"
          icon={Clock}
          title={t("employeeConsumption.waitingForGmApproval")}
          description={t("employeeConsumption.noStockHasBeenDeductedYet")}
        />
      ) : null}

      {isApproved ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("employeeConsumption.consumptionApproved")}
          description={t("employeeConsumption.stockWasDeductedViaFefoStockmovement")}
        />
      ) : null}

      {isRejected ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("employeeConsumption.consumptionRejected")}
          description={t("employeeConsumption.stockIsUnchangedRejectionReasonIs")}
        />
      ) : null}

      <SectionCard icon={UserMinus} title={t("employeeConsumption.statusSummary")}>
        <MetricGrid columns={3}>
          <Metric icon={FileText} label={t("employeeConsumption.consumptionRecordId")} value={result.recordId} />
          <Metric icon={StatusIcon} label={t("employeeConsumption.status")} value={result.status} tone={visual.tone} />
          <Metric icon={UserMinus} label={t("employeeConsumption.submittedBy")} value={result.submittedBy} />
          <Metric icon={Clock} label={t("employeeConsumption.submittedAt")} value={formatDateTime(result.submittedAt)} />
          <Metric icon={ShieldCheck} label={t("employeeConsumption.approvedRejectedBy")} value={result.decidedBy ?? t("employeeConsumption.waiting")} tone={isPending ? "warning" : "default"} />
          <Metric icon={Clock} label={t("employeeConsumption.decisionTime")} value={result.decisionTime ?? t("employeeConsumption.notDecided")} tone={isPending ? "warning" : "default"} />
        </MetricGrid>

        {isRejected ? (
          <>
            <Separator className="my-4" />
            <OutcomeRow icon={AlertCircle} label={t("employeeConsumption.rejectionReason")} value={result.rejectionReason ?? t("employeeConsumption.missingMandatoryRejectionReason")} />
          </>
        ) : null}
      </SectionCard>

      <SectionCard
        icon={PackageCheck}
        title={t("employeeConsumption.consumptionDetails")}
        description={t("employeeConsumption.dateEmployeeGroupSkuLinesGrams")}
        contentClassName="space-y-4"
        contentPadding="bare"
      >
        <div className="px-4 pt-4">
          <MetricGrid columns={3}>
            <Metric icon={Clock} label={t("employeeConsumption.date")} value={result.date} />
            <Metric icon={PackageCheck} label={t("employeeConsumption.totalQuantity")} value={formatGrams(result.totalQuantity)} />
            <Metric icon={ReceiptText} label={t("employeeConsumption.estimatedOrFinalWacCost")} value={formatMoney(result.totalEstimatedCost)} />
          </MetricGrid>
        </div>

        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-44 ps-4">{t("employeeConsumption.employeeGroup")}</TableHead>
                <TableHead className="min-w-44">{t("employeeConsumption.sku")}</TableHead>
                <TableHead className="min-w-36">{t("employeeConsumption.quantityInGrams")}</TableHead>
                <TableHead className="min-w-44">{t("employeeConsumption.classification")}</TableHead>
                <TableHead className="min-w-36">{t("employeeConsumption.wacCost")}</TableHead>
                <TableHead className="min-w-52">{t("employeeConsumption.notes")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.lines.map((line, index) => (
                <TableRow key={`${line.employeeGroup}-${line.sku}-${index}`}>
                  <TableCell className="ps-4 text-sm font-medium">{line.employeeGroup}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{line.sku}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.quantityGrams)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("h-5 text-[10px]", toneBadge["info"])}>
                      {line.classification}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.wacCost, 4)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{line.notes || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>

      <OutcomeList
        title={t("employeeConsumption.systemOutcome")}
        actions={
          <>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5" />
                {t("employeeConsumption.backToEmployeeConsumption")}
              </a>
            </Button>
            {isApproved ? (
              <ViewDetailsDialog
                trigger={<Button variant="outline" className="w-full gap-1.5"><ReceiptText className="size-3.5" />{t("employeeConsumption.viewTransfervoucher")}</Button>}
                title={t("Transfer voucher details", "تفاصيل سند التحويل")}
                description={result.transferVoucherId ? shortId(result.transferVoucherId, "TV") : result.recordId}
                closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                dir={dir}
              >
                <DetailsDialogGrid>
                  <DetailsDialogItem wide label={t("Transfer voucher", "سند التحويل")} value={<bdi>{result.transferVoucherId ?? t("Not available", "غير متاح")}</bdi>} valueClassName="font-mono text-xs" />
                  <DetailsDialogItem label={t("employeeConsumption.consumptionRecordId")} value={<bdi>{result.recordId}</bdi>} valueClassName="font-mono text-xs" />
                  <DetailsDialogItem label={t("employeeConsumption.status")} value={result.status} />
                  <DetailsDialogItem label={t("employeeConsumption.date")} value={result.date} />
                  <DetailsDialogItem label={t("employeeConsumption.totalQuantity")} value={formatGrams(result.totalQuantity)} valueClassName="font-mono tabular-nums" />
                  <DetailsDialogItem label={t("Financial push status", "حالة الإرسال المالي")} value={result.financialPushStatus} />
                  <DetailsDialogItem wide label={t("employeeConsumption.estimatedOrFinalWacCost")} value={formatMoney(result.totalEstimatedCost)} valueClassName="font-mono tabular-nums" />
                </DetailsDialogGrid>
              </ViewDetailsDialog>
            ) : null}
            <Button className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory/employee-consumption-record">
                <Plus className="size-3.5" />
                {t("employeeConsumption.recordAnotherConsumption")}
              </a>
            </Button>
          </>
        }
      >
        {isPending ? (
          <>
            <OutcomeRow icon={Clock} label={t("employeeConsumption.waitingState")} value={t("employeeConsumption.pendingGeneralManagerDecision")} />
            <OutcomeRow icon={ShieldCheck} label={t("employeeConsumption.gmApprovalRequired")} value={t("employeeConsumption.recordCannotDeductStockBeforeApproval")} />
            <OutcomeRow icon={PackageCheck} label={t("employeeConsumption.noStockDeductedYet")} value={t("employeeConsumption.fefoPreviewRemainsInformational")} />
          </>
        ) : null}

        {isApproved ? (
          <>
            {/* ponytail: fefoBatch smuggles "CODE:<location guid>" so submit() can parse the id
                back out. Only the code half is meant for the screen. */}
            <OutcomeRow icon={PackageCheck} label={t("employeeConsumption.stockDeductedViaFefo")} value={result.lines.map((line) => line.fefoBatch.split(":")[0]).join(", ")} />
            <OutcomeRow icon={FileText} label={t("employeeConsumption.stockmovementCreated")} value={result.stockMovementId ? shortId(result.stockMovementId, "SM") : t("Not linked yet", "لم يُربط بعد")} />
            <OutcomeRow icon={ReceiptText} label={t("employeeConsumption.transfervoucherGenerated")} value={result.transferVoucherId ? shortId(result.transferVoucherId, "TV") : t("Not linked yet", "لم يُربط بعد")} />
            <OutcomeRow icon={CheckCircle2} label={t("employeeConsumption.financialDepartmentPushStatus")} value={result.financialPushStatus} />
          </>
        ) : null}

        {isRejected ? (
          <>
            <OutcomeRow icon={PackageCheck} label={t("employeeConsumption.stockUnchanged")} value={t("employeeConsumption.noFefoDeductionOrStockmovementWas")} />
            <OutcomeRow icon={AlertCircle} label={t("employeeConsumption.mandatoryRejectionReason")} value={result.rejectionReason ?? t("employeeConsumption.missing")} />
          </>
        ) : null}
      </OutcomeList>
    </PageContainer>
    </ProtectedRoute>
  );
}
