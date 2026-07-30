"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  Save,
  Send,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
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
import { useAdjustmentDraft } from "../application/use-adjustment-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import { getAdjustmentErrors, type AdjustmentErrorKey } from "../domain/validation";
import { AdjustmentLineDialog } from "./adjustment-line-dialog";

export function InventoryAdjustmentPage() {
  const { t, dir } = useFactoryTranslation();
  const { can } = useSession();
  const router = useRouter();
  const controller = useAdjustmentDraft();
  const canSubmit = can({ allOf: ["adjustments.submit"] });

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [isEditing, setIsEditing] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  // Remount on every open so cancelling never leaks staged form changes.
  const [dialogSession, setDialogSession] = React.useState(0);

  const errorLabel = React.useCallback(
    (key: AdjustmentErrorKey): string => {
      const labels: Record<AdjustmentErrorKey, string> = {
        "Selected batch must exist": t("inventoryAdjustment.batchMustExist"),
        "Stock must belong to Main Inventory": t("inventoryAdjustment.stockMustBelongToMainInventory"),
        "Quantity must be greater than zero": t("inventoryAdjustment.quantityMustBeGreaterThanZero"),
        "Quantity must not exceed available stock": t("inventoryAdjustment.insufficientAvailableStock"),
        "Evidence attachment is required": t("inventoryAdjustment.evidenceIsRequiredBeforeSubmission"),
        "Reason code must be allowed": t("inventoryAdjustment.reasonCodeNotAllowed"),
      };
      return labels[key];
    },
    [t],
  );

  const details = React.useMemo(
    () =>
      controller.hasDraft && controller.selectedSku
        ? [
            {
              draft: controller.draft,
              sku: controller.selectedSku,
              batch: controller.selectedBatch,
              validation: controller.validation,
              errors: getAdjustmentErrors(controller.validation),
            },
          ]
        : [],
    [
      controller.draft,
      controller.hasDraft,
      controller.selectedBatch,
      controller.selectedSku,
      controller.validation,
    ],
  );
  const pagination = usePagination(details);

  function openCreate() {
    setIsEditing(false);
    setDialogSession((current) => current + 1);
    setDialogOpen(true);
  }

  function openEdit() {
    setIsEditing(true);
    setDialogSession((current) => current + 1);
    setDialogOpen(true);
  }

  async function handleSubmit() {
    const result = await controller.submit();
    if (result) {
      router.replace("/dashboard/inventory/inventory-adjustment/approval-status");
    }
  }

  if (controller.loading) {
    return (
      <ProtectedRoute check={{ allOf: ["adjustments.submit"] }}>
        <PageLoading variant="form" />
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute check={{ allOf: ["adjustments.submit"] }}>
      <PageContainer>
        <PageHeader
          icon={SlidersHorizontal}
          iconTone="warning"
          title={t("inventoryAdjustment.inventoryAdjustment")}
          description={t("inventoryAdjustment.recordNonTheftStockAdjustmentsFor")}
        />

        {controller.submitted ? (
          <StatusBanner
            tone="success"
            icon={CheckCircle2}
            title={t("inventoryAdjustment.submittedForGmApproval")}
            description={t("inventoryAdjustment.theAdjustmentDraftIsLockedFor")}
          />
        ) : null}

        {controller.draftSaved ? (
          <StatusBanner
            tone="info"
            icon={Save}
            title={t("inventoryAdjustment.draftSaved")}
            description={t("inventoryAdjustment.draftSavedDescription")}
          />
        ) : null}

        {controller.error ? (
          <StatusBanner
            tone="danger"
            icon={AlertCircle}
            title={t("inventoryAdjustment.recordHasValidationErrors")}
            description={controller.error}
          />
        ) : null}

        {controller.hasDraft && controller.validation.hasErrors ? (
          <StatusBanner
            tone="danger"
            icon={AlertCircle}
            title={t("inventoryAdjustment.recordHasValidationErrors")}
            description={t("inventoryAdjustment.fixAdjustmentBeforeSubmitting")}
          />
        ) : null}

        {controller.validation.theftBlocked ? (
          <StatusBanner
            tone="danger"
            icon={AlertCircle}
            title={t("inventoryAdjustment.theftIsRestrictedToGeneralManager")}
            description={t("inventoryAdjustment.inventoryManagerCannotSubmitTheftAdjustments")}
          />
        ) : null}

        {controller.skus.length === 0 ? (
          <EmptyState
            data-testid="adjustment-no-stock-state"
            className="min-h-[26rem] p-12"
            icon={SlidersHorizontal}
            title={t("inventoryAdjustment.noAdjustableStock")}
            description={t("inventoryAdjustment.noAdjustableStockDescription")}
            action={
              <Button variant="outline" asChild>
                <a href="/dashboard/inventory">{t("inventoryAdjustment.backToInventory")}</a>
              </Button>
            }
          />
        ) : !controller.hasDraft ? (
          <EmptyState
            data-testid="adjustment-empty-state"
            className="min-h-[26rem] p-12"
            icon={SlidersHorizontal}
            title={t("inventoryAdjustment.noAdjustmentYet")}
            description={t("inventoryAdjustment.noAdjustmentYetDescription")}
            action={
              <Button className="gap-1.5" onClick={openCreate}>
                <Plus aria-hidden="true" className="size-4" />
                {t("inventoryAdjustment.addNewAdjustment")}
              </Button>
            }
          />
        ) : (
          <Card>
            <CardHeaderLayout
              title={t("inventoryAdjustment.adjustmentDetails")}
              description={t("inventoryAdjustment.adjustmentSummary", {
                quantity: formatGrams(controller.validation.quantity),
                value: formatMoney(controller.validation.estimatedCostImpact),
              })}
              leading={<SlidersHorizontal aria-hidden="true" className="size-4 text-muted-foreground" />}
              controlsLabel={t("inventoryAdjustment.actions")}
              controls={
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={controller.saveDraft}
                  >
                    <Save aria-hidden="true" className="size-3.5" />
                    {t("inventoryAdjustment.saveDraft")}
                  </Button>
                  {canSubmit ? (
                    <Button
                      size="sm"
                      className="gap-1.5"
                      disabled={controller.validation.hasErrors || controller.submitting}
                      onClick={handleSubmit}
                    >
                      {controller.submitting ? (
                        <Spinner className="size-3.5" />
                      ) : (
                        <Send aria-hidden="true" className="size-3.5" />
                      )}
                      {t("inventoryAdjustment.submitForGmApproval")}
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
                      <TableHead className="min-w-44 ps-4">{t("inventoryAdjustment.sku")}</TableHead>
                      <TableHead className="min-w-40">{t("inventoryAdjustment.batch")}</TableHead>
                      <TableHead className="min-w-36">{t("inventoryAdjustment.reasonCode")}</TableHead>
                      <TableHead className="min-w-36">{t("inventoryAdjustment.quantityInGrams")}</TableHead>
                      <TableHead className="min-w-40">{t("inventoryAdjustment.stockAvailability")}</TableHead>
                      <TableHead className="min-w-40">{t("inventoryAdjustment.estimatedCostImpact")}</TableHead>
                      <TableHead className="min-w-44">{t("inventoryAdjustment.evidenceAttachment")}</TableHead>
                      <TableHead className="min-w-40">{t("inventoryAdjustment.notes")}</TableHead>
                      <TableHead className="min-w-40">{t("inventoryAdjustment.validationStatus")}</TableHead>
                      <TableActionHead actionCount={2}>{t("inventoryAdjustment.actions")}</TableActionHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagination.pageItems.map(({ draft, sku, batch, validation, errors }) => (
                      <TableRow key="current-adjustment">
                        <TableCell className="ps-4 text-xs">{sku.name}</TableCell>
                        <TableCell className="font-mono text-xs">{batch?.id ?? t("inventoryAdjustment.noBatchSelected")}</TableCell>
                        <TableCell className="text-xs">{draft.reasonCode}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {validation.quantityValid ? formatGrams(validation.quantity) : "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {formatGrams(validation.remainingQuantity)}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold tabular-nums">
                          {formatMoney(validation.estimatedCostImpact)}
                        </TableCell>
                        <TableCell className="max-w-52 truncate text-xs" title={draft.evidenceName}>
                          {draft.evidenceName || "—"}
                        </TableCell>
                        <TableCell className="max-w-52 truncate text-xs text-muted-foreground" title={draft.notes}>
                          {draft.notes || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("h-5 text-[10px]", errors.length ? toneBadge.danger : toneBadge.success)}
                          >
                            {errors.length ? errorLabel(errors[0]) : t("inventoryAdjustment.valid")}
                          </Badge>
                        </TableCell>
                        <TableActionCell actionCount={2}>
                          <TableActionButton
                            label={t("inventoryAdjustment.editAdjustment")}
                            onClick={openEdit}
                          >
                            <Pencil className="size-3" />
                          </TableActionButton>
                          <TableActionButton
                            variant="destructive"
                            label={t("inventoryAdjustment.removeAdjustment")}
                            onClick={() => setDeleteOpen(true)}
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

        <AdjustmentLineDialog
          key={dialogSession}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          controller={controller}
          isEditing={isEditing}
          errorLabel={errorLabel}
        />

        <DestructiveActionDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          dir={dir}
          icon={<Trash2 aria-hidden="true" className="size-5" />}
          title={t("inventoryAdjustment.removeAdjustment")}
          description={t("inventoryAdjustment.removeAdjustmentConfirm")}
          cancelLabel={t("inventoryAdjustment.cancel")}
          confirmLabel={t("inventoryAdjustment.remove")}
          fallbackErrorMessage={t("inventoryAdjustment.recordHasValidationErrors")}
          onConfirm={() => {
            controller.removeDraft();
            setDeleteOpen(false);
          }}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
