"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Pencil, Plus, Save, Send, Trash2, UserMinus } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeaderLayout,
  DestructiveActionDialog,
  EmptyState,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  PageLoading,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TablePagination,
} from "@/components";
import { toneBadge, useFactoryTranslation, usePagination } from "../../../lib";
import { useConsumptionRecord } from "../application/use-consumption-record";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { ConsumptionLine, LineErrorKey } from "../domain/types";
import { ConsumptionLineDialog } from "./consumption-line-dialog";

export function EmployeeConsumptionPage() {
  const { t, dir } = useFactoryTranslation();
  const { can } = useSession();
  const router = useRouter();
  const controller = useConsumptionRecord();
  const canSubmit = can({ allOf: ["employee_consumption.submit"] });

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingLine, setEditingLine] = React.useState<ConsumptionLine | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ConsumptionLine | null>(null);
  // Bumped on every open so the dialog remounts with freshly seeded lines.
  const [dialogSession, setDialogSession] = React.useState(0);
  const dialogTriggerRef = React.useRef<HTMLElement | null>(null);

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

  const hasLines = controller.lines.length > 0;
  const pagination = usePagination(controller.details);

  function openCreate(event: React.MouseEvent<HTMLElement>) {
    dialogTriggerRef.current = event.currentTarget;
    setEditingLine(null);
    setDialogSession((current) => current + 1);
    setDialogOpen(true);
  }

  function openEdit(line: ConsumptionLine, trigger: HTMLElement) {
    dialogTriggerRef.current = trigger;
    setEditingLine(line);
    setDialogSession((current) => current + 1);
    setDialogOpen(true);
  }

  async function handleSubmit() {
    const result = await controller.submit();
    if (result) {
      router.replace("/dashboard/inventory/employee-consumption-record/approval-status");
    }
  }

  if (controller.loading) {
    return (
      <ProtectedRoute check={{ allOf: ["employee_consumption.read"] }}>
        <PageLoading variant="form" />
      </ProtectedRoute>
    );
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
              <a href="/dashboard/inventory/employee-consumption-history">{t("View history", "عرض السجل")}</a>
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

        {controller.hasErrors ? (
          <StatusBanner
            tone="danger"
            icon={AlertCircle}
            title={t("employeeConsumption.recordHasValidationErrors")}
            description={t("employeeConsumption.fixInvalidLinesBeforeSubmittingFor")}
          />
        ) : null}

        {!hasLines ? (
          <EmptyState
            data-testid="consumption-empty-state"
            className="min-h-[26rem] p-12"
            icon={UserMinus}
            title={t("employeeConsumption.noConsumptionLinesYet")}
            description={t("employeeConsumption.noConsumptionLinesYetDescription")}
            action={
              <Button className="gap-1.5" onClick={openCreate}>
                <Plus aria-hidden="true" className="size-4" />
                {t("employeeConsumption.addNewLine")}
              </Button>
            }
          />
        ) : (
          <Card>
            <CardHeaderLayout
              title={t("employeeConsumption.consumptionLines")}
              description={t("employeeConsumption.consumptionLinesSummary", {
                lines: controller.details.length,
                quantity: formatGrams(controller.totalQuantity),
                value: formatMoney(controller.totalEstimatedCost),
              })}
              leading={<UserMinus aria-hidden="true" className="size-4 text-muted-foreground" />}
              controlsLabel={t("employeeConsumption.actions")}
              controls={
                <>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={openCreate}>
                    <Plus aria-hidden="true" className="size-3.5" />
                    {t("employeeConsumption.addNewLine")}
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={controller.saveDraft}>
                    <Save aria-hidden="true" className="size-3.5" />
                    {t("employeeConsumption.saveDraft")}
                  </Button>
                  {canSubmit ? (
                    <Button
                      size="sm"
                      className="gap-1.5"
                      disabled={controller.hasErrors || controller.submitting}
                      onClick={handleSubmit}
                    >
                      {controller.submitting ? (
                        <Spinner className="size-3.5" />
                      ) : (
                        <Send aria-hidden="true" className="size-3.5" />
                      )}
                      {t("employeeConsumption.submitForGmApproval")}
                    </Button>
                  ) : null}
                </>
              }
            />
            <CardContent className="p-0">
              <DataTableScroll divider>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-44 ps-4">{t("employeeConsumption.employeeGroup")}</TableHead>
                      <TableHead className="min-w-44">{t("employeeConsumption.sku")}</TableHead>
                      <TableHead className="min-w-36">{t("employeeConsumption.quantityInGrams")}</TableHead>
                      <TableHead className="min-w-40">{t("employeeConsumption.stockAvailability")}</TableHead>
                      <TableHead className="min-w-36">{t("employeeConsumption.estimatedWacCost")}</TableHead>
                      <TableHead className="min-w-40">{t("employeeConsumption.notesReason")}</TableHead>
                      <TableHead className="min-w-40">{t("employeeConsumption.validationStatus")}</TableHead>
                      <TableActionHead actionCount={2}>{t("employeeConsumption.actions")}</TableActionHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagination.pageItems.map(({ line, sku, quantity, estimatedCost, errors }) => (
                      <TableRow key={line.id}>
                        <TableCell className="ps-4 text-xs">{line.employeeGroup}</TableCell>
                        <TableCell className="text-xs">{sku.name}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {Number.isFinite(quantity) ? formatGrams(quantity) : "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {formatGrams(sku.availableUnexpiredGrams)}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold tabular-nums">
                          {formatMoney(estimatedCost)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{line.notes || "—"}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("h-5 text-[10px]", errors.length ? toneBadge.danger : toneBadge.success)}
                          >
                            {errors.length ? lineErrorLabel(errors[0]) : t("employeeConsumption.valid")}
                          </Badge>
                        </TableCell>
                        <TableActionCell actionCount={2}>
                          <TableActionButton
                            label={t("employeeConsumption.editConsumptionLine")}
                            onClick={(event) => openEdit(line, event.currentTarget)}
                          >
                            <Pencil className="size-3" />
                          </TableActionButton>
                          <TableActionButton
                            variant="destructive"
                            label={t("employeeConsumption.removeLine")}
                            onClick={() => setDeleteTarget(line)}
                          >
                            <Trash2 className="size-3" />
                          </TableActionButton>
                        </TableActionCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableScroll>
              <TablePagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                pageSize={pagination.pageSize}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
              />
            </CardContent>
          </Card>
        )}

        <ConsumptionLineDialog
          key={dialogSession}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          controller={controller}
          editingLine={editingLine}
          lineErrorLabel={lineErrorLabel}
          returnFocusRef={dialogTriggerRef}
        />

        <DestructiveActionDialog
          open={deleteTarget !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          dir={dir}
          icon={<Trash2 aria-hidden="true" className="size-5" />}
          title={t("employeeConsumption.removeLine")}
          description={t("employeeConsumption.removeLineConfirm")}
          cancelLabel={t("employeeConsumption.cancel")}
          confirmLabel={t("employeeConsumption.remove")}
          fallbackErrorMessage={t("employeeConsumption.recordHasValidationErrors")}
          onConfirm={() => {
            if (deleteTarget) controller.removeLine(deleteTarget.id);
            setDeleteTarget(null);
          }}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
