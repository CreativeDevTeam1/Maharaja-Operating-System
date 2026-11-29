"use client";

import * as React from "react";
import { PackageCheck, PackagePlus, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeaderLayout,
  DestructiveActionDialog,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStateRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TablePagination,
  UnsavedChangesGuard,
} from "@/components";
import { shortId, useFactoryTranslation, usePagination } from "../../../lib";
import { useReceiptDraft } from "../application/use-receipt-draft";
import { formatMoney, formatQuantity } from "../domain/formatting";
import type { BlockingErrorKey, LineErrorKey, ReceiptLineInput } from "../domain/types";
import { ReceiptLineDialog } from "./receipt-line-dialog";

export function NewGoodsReceiptPage() {
  const { t, dir, isRtl, language } = useFactoryTranslation();
  const controller = useReceiptDraft();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingLine, setEditingLine] = React.useState<ReceiptLineInput | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ReceiptLineInput | null>(null);
  const [resultOpen, setResultOpen] = React.useState(false);
  // Bumped on every open so the dialog remounts with freshly seeded lines.
  const [dialogSession, setDialogSession] = React.useState(0);
  const dialogTriggerRef = React.useRef<HTMLElement | null>(null);

  const blockingErrorLabel = React.useCallback(
    (key: BlockingErrorKey) => {
      const labels: Record<BlockingErrorKey, string> = {
        "Missing invoice attachment": t("goodsReceipts.missingInvoiceAttachment"),
        "Expiry missing for perishable SKU": t("goodsReceipts.expiryMissingForPerishableSku"),
        "Invalid supplier/SKU": t("goodsReceipts.invalidSupplierSku"),
        "Quantity less than or equal to zero": t("goodsReceipts.quantityLessThanOrEqualTo"),
        "Upload failure": t("goodsReceipts.uploadFailure"),
        "Finance export failure warning": t("goodsReceipts.financeExportFailureWarning"),
        "Invalid receipt line": t("goodsReceipts.invalidReceiptLine"),
      };
      return labels[key];
    },
    [t],
  );

  const lineErrorLabel = React.useCallback(
    (key: LineErrorKey) => {
      const labels: Record<LineErrorKey, string> = {
        "SKU required": t("goodsReceipts.skuRequired"),
        "Inactive SKU": t("goodsReceipts.inactiveSku"),
        "Quantity must be greater than zero": t("goodsReceipts.quantityMustBeGreaterThanZero"),
        "Total cost must be greater than zero": t("goodsReceipts.totalCostMustBeGreaterThan"),
        "Expiry required": t("goodsReceipts.expiryRequired"),
        "Tax rate must be between 0 and 100": t("goodsReceipts.invalidTaxRate"),
      };
      return labels[key];
    },
    [t],
  );

  const hasLines = controller.draft.lines.length > 0;
  const pagination = usePagination(controller.details);

  function openCreate(event: React.MouseEvent<HTMLElement>) {
    dialogTriggerRef.current = event.currentTarget;
    setEditingLine(null);
    setDialogSession((current) => current + 1);
    setDialogOpen(true);
  }

  function openEdit(line: ReceiptLineInput, trigger: HTMLElement) {
    dialogTriggerRef.current = trigger;
    setEditingLine(line);
    setDialogSession((current) => current + 1);
    setDialogOpen(true);
  }

  async function submitReceipt() {
    const result = await controller.save();
    if (result) setResultOpen(true);
  }

  return (
    <PageContainer>
      <PageHeader
        icon={PackageCheck}
        iconTone="success"
        title={t("goodsReceipts.newGoodsReceipt")}
        description={t("goodsReceipts.recordSupplierDeliveredStockIntoMain")}
      />

      {controller.validated && controller.blockingErrors.length > 0 ? (
        <StatusBanner
          tone="danger"
          title={t("goodsReceipts.receiptCannotBeSaved")}
          description={Array.from(new Set(controller.blockingErrors)).map(blockingErrorLabel).join(", ")}
        />
      ) : null}

      {controller.saveError ? (
        <StatusBanner
          tone="danger"
          title={t("goodsReceipts.receiptCannotBeSaved")}
          description={controller.saveError}
        />
      ) : null}

      {controller.financeWarning ? (
        <StatusBanner
          tone="warning"
          title={t("goodsReceipts.financeExportFailureWarning")}
          description={t("goodsReceipts.highValueReceiptsAreSavedThen")}
        />
      ) : null}

      {!hasLines ? (
        <EmptyState
          data-testid="receipt-empty-state"
          className="min-h-[26rem] p-12"
          icon={PackagePlus}
          title={t("goodsReceipts.noReceiptLinesYet")}
          description={t("goodsReceipts.noReceiptLinesYetDescription")}
          action={
            <Button className="gap-1.5" onClick={openCreate} disabled={controller.loading}>
              {controller.loading ? <Spinner className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
              {t("goodsReceipts.addNewReceipt")}
            </Button>
          }
        />
      ) : (
        <Card>
          <CardHeaderLayout
            title={t("goodsReceipts.receiptLines")}
            description={t("goodsReceipts.receiptLinesSummary", {
              lines: controller.details.length,
              value: formatMoney(controller.totals.totalValue),
            })}
            leading={<PackagePlus aria-hidden="true" className="size-4 text-muted-foreground" />}
            controlsLabel={t("goodsReceipts.actions")}
            controls={
              <>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={openCreate}>
                  <Plus aria-hidden="true" className="size-3.5" />
                  {t("goodsReceipts.addNewLine")}
                </Button>
                <Button size="sm" className="gap-1.5" onClick={submitReceipt} disabled={controller.saving}>
                  {controller.saving ? <Spinner className="size-3.5" /> : <Save aria-hidden="true" className="size-3.5" />}
                  {t("goodsReceipts.saveReceipt")}
                </Button>
              </>
            }
          />
          <CardContent className="p-0">
            <DataTableScroll divider>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-52 ps-4">{t("goodsReceipts.skuDropdown")}</TableHead>
                    <TableHead className="min-w-32">{t("goodsReceipts.quantity")}</TableHead>
                    <TableHead className="min-w-36">{t("goodsReceipts.unitPrice")}</TableHead>
                    <TableHead className="min-w-36">{t("goodsReceipts.expiryDate")}</TableHead>
                    <TableHead className="min-w-40">{t("goodsReceipts.paymentType")}</TableHead>
                    <TableHead className="min-w-40">{t("goodsReceipts.taxTreatment")}</TableHead>
                    <TableHead className="min-w-28">{t("goodsReceipts.lineTotal")}</TableHead>
                    <TableHead className="min-w-36">{t("goodsReceipts.validationStatus")}</TableHead>
                    <TableActionHead actionCount={2}>{t("goodsReceipts.actions")}</TableActionHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {controller.loading ? (
                    <TableStateRow colSpan={9} state="loading">{t("common.loadingRows")}</TableStateRow>
                  ) : null}
                  {pagination.pageItems.map(({ line, sku, quantity, unitPrice, lineTotal, errors }) => (
                    <TableRow key={line.id}>
                      <TableCell className="ps-4 text-xs">
                        {sku ? `${sku.code} - ${isRtl ? sku.nameAr ?? sku.name : sku.nameEn ?? sku.name}` : t("goodsReceipts.skuRequired")}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {Number.isFinite(quantity) && quantity > 0 && sku
                          ? formatQuantity(quantity, sku.unitOfMeasure, language === "ar" ? "ar" : "en")
                          : "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {Number.isFinite(unitPrice) && unitPrice > 0 ? formatMoney(unitPrice, 3) : "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {line.expiryDate || (line.perishable ? "—" : t("goodsReceipts.no"))}
                        {/* ponytail: perishability is a name-keyword guess (isLikelyPerishable);
                            upgrade path is a Perishable/ShelfLifeDays field on the SKU. */}
                      </TableCell>
                      <TableCell className="text-xs">
                        {line.paymentType === "cash" ? t("goodsReceipts.cash") : t("goodsReceipts.credit")}
                      </TableCell>
                      <TableCell className="text-xs">
                        {line.taxTreatment === "taxable"
                          ? `${t("goodsReceipts.taxable")} ${line.taxRate}%`
                          : t("goodsReceipts.exempt")}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(lineTotal)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-5 text-[10px]",
                            errors.length
                              ? "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground"
                              : "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground",
                          )}
                        >
                          {errors.length ? lineErrorLabel(errors[0]) : t("goodsReceipts.valid")}
                        </Badge>
                      </TableCell>
                      <TableActionCell actionCount={2}>
                        <TableActionButton
                          label={t("goodsReceipts.editReceiptLine")}
                          onClick={(event) => openEdit(line, event.currentTarget)}
                        >
                          <Pencil className="size-3" />
                        </TableActionButton>
                        <TableActionButton
                          variant="destructive"
                          label={t("goodsReceipts.removeLine")}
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
              disabled={controller.loading}
            />
          </CardContent>
        </Card>
      )}

      <ReceiptLineDialog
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
        title={t("goodsReceipts.removeLine")}
        description={t("goodsReceipts.removeLineConfirm")}
        cancelLabel={t("goodsReceipts.cancel")}
        confirmLabel={t("goodsReceipts.remove")}
        fallbackErrorMessage={t("goodsReceipts.receiptCannotBeSaved")}
        onConfirm={() => {
          if (deleteTarget) controller.removeLine(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />

      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent size="sm" dir={dir}>
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="icon-sm" className="absolute end-3 top-3" aria-label={t("Close", "إغلاق")}><X aria-hidden="true" /></Button>
          </DialogClose>
          <DialogHeader>
            <DialogTitle>{t("Receipt saved", "تم حفظ الاستلام")}</DialogTitle>
            <DialogDescription>{t("Inventory was updated and the receipt is available in saved receipts.", "تم تحديث المخزون والاستلام متاح في الاستلامات المحفوظة.")}</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-2 gap-3 rounded-md bg-muted px-3 py-2 text-sm">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">{t("Invoice number", "رقم الفاتورة")}</dt>
              <dd className="truncate font-mono font-medium" dir="ltr">{controller.saveResult?.invoiceNumber}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">{t("Receipt reference", "مرجع الاستلام")}</dt>
              <dd className="truncate font-mono font-medium" dir="ltr">{shortId(controller.saveResult?.purchaseInvoiceId ?? "", "GR")}</dd>
            </div>
          </dl>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">{t("Close", "إغلاق")}</Button></DialogClose>
            <Button asChild><a href={`/dashboard/inventory/goods-receipts?highlight=${encodeURIComponent(controller.saveResult?.purchaseInvoiceId ?? "")}`}>{t("View receipt", "عرض الاستلام")}</a></Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UnsavedChangesGuard
        dirty={controller.isDirty && !controller.saving}
        title={t("goodsReceipts.unsavedChanges")}
        description={t("goodsReceipts.unsavedChangesDescription")}
        leaveLabel={t("goodsReceipts.leaveWithoutSaving")}
        stayLabel={t("goodsReceipts.keepEditing")}
        backHref="/dashboard/inventory"
      />
    </PageContainer>
  );
}
