"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  PackageSearch,
  Plus,
  Save,
  Send,
  Trash2,
  UserMinus,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  DataTableScroll,
  DatePicker,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  SummaryGrid,
  SummaryItem,
  TableActionButton,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { toneBadge, useFactoryTranslation } from "../../../lib";
import { useConsumptionRecord } from "../application/use-consumption-record";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { LineErrorKey } from "../domain/types";

export function EmployeeConsumptionPage() {
  const { t, dir } = useFactoryTranslation();
  const { can } = useSession();
  const router = useRouter();
  const controller = useConsumptionRecord();
  const canSubmit = can({ allOf: ["employee_consumption.submit"] });

  const lineErrorLabel = React.useCallback(
    (key: LineErrorKey): string => {
      const labels: Record<LineErrorKey, string> = {
        "SKU must allow EMPLOYEE_CONSUMPTION": t("employeeConsumption.skuNotAllowed"),
        "Quantity must be greater than zero": t("employeeConsumption.quantityMustBe0"),
        "Quantity must be in grams": t("employeeConsumption.quantityMustBeGrams"),
        "Enough unexpired stock must be available": t("employeeConsumption.insufficientUnexpiredStock"),
        "No negative stock": t("employeeConsumption.negativeStockBlocked"),
      };
      return labels[key];
    },
    [t],
  );

  async function handleSubmit() {
    const result = await controller.submit();
    if (result) {
      router.replace("/dashboard/inventory/employee-consumption-record/approval-status");
    }
  }

  if (controller.loading) {
    return <ProtectedRoute check={{ allOf: ["employee_consumption.read"] }}><PageLoading variant="form" /></ProtectedRoute>;
  }

  return (
    <ProtectedRoute check={{ allOf: ["employee_consumption.read"] }}>
    <PageContainer>
      <PageHeader
        icon={UserMinus}
        iconTone="info"
        title={t("employeeConsumption.employeeConsumptionRecord")}
        description={t("employeeConsumption.inventoryManagerRecordsAuthorizedDailyEmployee")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5" />
              {t("employeeConsumption.cancel")}
            </a>
          </Button>
        }
      />

      {controller.submitted ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("employeeConsumption.submittedForGmApproval")}
          description={t("employeeConsumption.theEmployeeConsumptionRecordIsAwaiting")}
        />
      ) : null}

      {controller.draftSaved ? (
        <StatusBanner
          tone="info"
          icon={Save}
          title={t("employeeConsumption.draftSaved")}
          description={t("employeeConsumption.youCanReturnAndSubmitIt")}
        />
      ) : null}

      {controller.error ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("employeeConsumption.recordHasValidationErrors")}
          description={controller.error}
        />
      ) : null}

      <SectionCard icon={ClipboardList} title={t("employeeConsumption.topSummary")}>
        <SummaryGrid columns={5}>
          <div className="rounded-md border border-border/60 p-2.5 sm:p-3">
            <p className="text-[11px] text-muted-foreground sm:text-xs">{t("employeeConsumption.date")}</p>
            <div className="mt-1.5 sm:mt-2">
              <DatePicker value={controller.date} onChange={controller.setDate} placeholder={t("employeeConsumption.selectDate")} dir={dir} />
            </div>
          </div>
          <SummaryItem label={t("employeeConsumption.status")} value={t("employeeConsumption.draft")} />
          <SummaryItem label={t("employeeConsumption.submittedBy")} value={t("employeeConsumption.inventoryManager")} />
          <SummaryItem label={t("employeeConsumption.approvalRequired")} value={t("employeeConsumption.generalManager")} />
          <SummaryItem label={t("employeeConsumption.classification")} value="EMPLOYEE_CONSUMPTION" />
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={UserMinus}
        title={t("employeeConsumption.consumptionForm")}
        description={t("employeeConsumption.addEmployeeGroupSkuQuantityIn")}
        headerActions={
          <Button size="sm" className="gap-1.5" onClick={controller.addLine}>
            <Plus className="size-3.5" />
            {t("employeeConsumption.addLine")}
          </Button>
        }
        contentClassName="space-y-4"
      >
        {controller.lines.map((line, index) => (
          <div key={line.id} className="rounded-md border border-border bg-muted/20 p-3">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_160px_1fr_auto]">
              <div className="space-y-1.5">
                <Label className="text-xs">{t("employeeConsumption.employeeOrEmployeeGroup")}</Label>
                <Select value={line.employeeGroup} onValueChange={(value) => controller.updateLine(line.id, { employeeGroup: value })}>
                  <SelectTrigger className="w-full bg-background" aria-label={t("employeeConsumption.employee")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {controller.lookups.employees.map((employee) => (
                      <SelectItem key={employee} value={employee}>
                        {employee}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("employeeConsumption.sku")}</Label>
                <Select value={line.skuId} onValueChange={(value) => controller.updateLine(line.id, { skuId: value })}>
                  <SelectTrigger className="w-full bg-background" aria-label={t("employeeConsumption.sku")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {controller.lookups.skus.map((sku) => (
                      <SelectItem key={sku.id} value={sku.id}>
                        {sku.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("employeeConsumption.quantityInGrams")}</Label>
                <Input type="number" min="0" step="1" aria-label={t("employeeConsumption.quantityInGrams")} value={line.quantityGrams} onChange={(event) => controller.updateLine(line.id, { quantityGrams: event.target.value })} className="bg-background font-mono" dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("employeeConsumption.notesReason")}</Label>
                <Textarea aria-label={t("employeeConsumption.notesReason")} value={line.notes} onChange={(event) => controller.updateLine(line.id, { notes: event.target.value })} className="min-h-9 resize-none bg-background" />
              </div>
              <div className="flex items-end">
                <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" disabled={controller.lines.length === 1} onClick={() => controller.removeLine(line.id)} aria-label={t("employeeConsumption.removeLine")}>
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {t("employeeConsumption.line")} {index + 1}
            </p>
          </div>
        ))}
      </SectionCard>

      <SectionCard icon={PackageSearch} title={t("employeeConsumption.lineTable")} contentPadding="bare">
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-44 ps-4">{t("employeeConsumption.employeeGroup")}</TableHead>
                <TableHead className="min-w-44">{t("employeeConsumption.sku")}</TableHead>
                <TableHead className="min-w-36">{t("employeeConsumption.quantityInGrams")}</TableHead>
                <TableHead className="min-w-44">{t("employeeConsumption.classification")}</TableHead>
                <TableHead className="min-w-40">{t("employeeConsumption.stockAvailability")}</TableHead>
                <TableHead className="min-w-36">{t("employeeConsumption.estimatedWacCost")}</TableHead>
                <TableHead className="min-w-40">{t("employeeConsumption.validationStatus")}</TableHead>
                <StickyActionsHead minWidth="4rem" className="text-end">
                  {t("employeeConsumption.remove")}
                </StickyActionsHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {controller.details.map(({ line, sku, quantity, estimatedCost, errors }) => (
                <TableRow key={line.id}>
                  <TableCell className="ps-4">{line.employeeGroup}</TableCell>
                  <TableCell>{sku.name}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{Number.isFinite(quantity) ? formatGrams(quantity) : "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("h-5 text-[10px]", toneBadge["info"])}>
                      EMPLOYEE_CONSUMPTION
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatGrams(sku.availableUnexpiredGrams)}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(estimatedCost)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("h-5 text-[10px]", errors.length ? toneBadge["danger"] : toneBadge["success"])}>
                      {errors.length ? lineErrorLabel(errors[0]) : t("employeeConsumption.valid")}
                    </Badge>
                  </TableCell>
                  <StickyActionsCell>
                    <TableActionButton variant="destructive" disabled={controller.lines.length === 1} onClick={() => controller.removeLine(line.id)} label={t("employeeConsumption.removeLine")}>
                      <Trash2 className="size-3" />
                    </TableActionButton>
                  </StickyActionsCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>

      <SectionCard icon={ClipboardList} title={t("employeeConsumption.systemPreview")} contentClassName="space-y-4">
        <SummaryGrid columns={4}>
          <SummaryItem label={t("employeeConsumption.totalQuantity")} value={formatGrams(controller.totalQuantity)} />
          <SummaryItem label={t("employeeConsumption.totalEstimatedCost")} value={formatMoney(controller.totalEstimatedCost)} />
          <SummaryItem label={t("employeeConsumption.fefoDeductionPreview")} value={controller.details.map((item) => item.sku.fefoBatch).join(", ")} />
          <SummaryItem label={t("employeeConsumption.transfervoucherPreview")} value={`EC-TV-${controller.date.replaceAll("-", "")}-DRAFT`} />
        </SummaryGrid>
        <StatusBanner
          tone="info"
          icon={PackageSearch}
          title={t("employeeConsumption.expiredBatchesSkippedByFefo")}
          description={t(`${controller.expiredSkippedCount} expired batch(es) skipped before deduction.`, `تم تخطي ${controller.expiredSkippedCount} دفعة منتهية قبل الخصم.`)}
        />
      </SectionCard>

      <ValidationPanel
        title={t("employeeConsumption.validationStates")}
        banner={
          controller.hasErrors ? (
            <StatusBanner
              tone="danger"
              icon={AlertCircle}
              title={t("employeeConsumption.recordHasValidationErrors")}
              description={t("employeeConsumption.fixInvalidLinesBeforeSubmittingFor")}
            />
          ) : null
        }
        actions={
          <>
            {canSubmit ? <Button className="w-full gap-1.5" disabled={controller.hasErrors || controller.submitting} onClick={handleSubmit}>
              <Send className="size-3.5" />
              {t("employeeConsumption.submitForGmApproval")}
            </Button> : null}
            <Button variant="outline" className="w-full gap-1.5" onClick={controller.saveDraft}>
              <Save className="size-3.5" />
              {t("employeeConsumption.saveDraft")}
            </Button>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5" />
                {t("employeeConsumption.cancel")}
              </a>
            </Button>
          </>
        }
      >
        <ValidationItem label={t("employeeConsumption.skuMustAllowEmployeeConsumption")} ok={controller.details.every((item) => item.sku.allowsEmployeeConsumption)} detail={t("employeeConsumption.onlyAuthorizedEmployeeConsumptionSkusCan")} />
        <ValidationItem label={t("employeeConsumption.quantityMustBeInGrams")} ok={controller.details.every((item) => Number.isInteger(item.quantity))} detail={t("employeeConsumption.allQuantitiesAreRecordedAsInteger")} />
        <ValidationItem label={t("employeeConsumption.quantityMustBeGreaterThanZero")} ok={controller.details.every((item) => Number.isFinite(item.quantity) && item.quantity > 0)} detail={t("employeeConsumption.zeroAndNegativeConsumptionLinesAre")} />
        <ValidationItem label={t("employeeConsumption.enoughUnexpiredStockMustBeAvailable")} ok={controller.details.every((item) => item.quantity <= item.sku.availableUnexpiredGrams)} detail={t("employeeConsumption.fefoOnlyConsidersUnexpiredStock")} />
        <ValidationItem label={t("employeeConsumption.expiredBatchesSkippedByFefo")} ok detail={t("employeeConsumption.expiredBatchesAreExcludedFromDeductions")} />
        <ValidationItem label={t("employeeConsumption.noNegativeStock")} ok={controller.details.every((item) => item.sku.availableUnexpiredGrams - item.quantity >= 0)} detail={t("employeeConsumption.thePreviewBlocksDeductionsThatWould")} />
      </ValidationPanel>
    </PageContainer>
    </ProtectedRoute>
  );
}
