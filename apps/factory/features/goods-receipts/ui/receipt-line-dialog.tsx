"use client";

import * as React from "react";
import { FileText, PackagePlus, Plus, Save, Trash2, Upload } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "@maharaja/ui";
import { DatePicker, FieldBlock, FieldError, FormGrid } from "@/components";
import { useFactoryTranslation } from "@/lib";
import { blankReceiptLine, type InvoiceTypeOption, type ReceiptDraftController } from "../application/use-receipt-draft";
import { detailLines } from "../domain/calculations";
import { formatMoney } from "../domain/formatting";
import type { LineErrorKey, ReceiptLineInput } from "../domain/types";
import { SearchableIdCombobox } from "./searchable-id-combobox";

export type ReceiptLineDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  controller: ReceiptDraftController;
  invoiceTypeOptions: InvoiceTypeOption[];
  /** Line being edited, or `null` to start a fresh batch. */
  editingLine: ReceiptLineInput | null;
  lineErrorLabel: (key: LineErrorKey) => string;
  returnFocusRef: React.RefObject<HTMLElement | null>;
};

/**
 * The single entry point for building a goods receipt.
 *
 * Section 1 captures supplier and invoice information; section 2 captures one
 * or more receipt lines. Lines are staged locally so they can be added,
 * edited, and removed freely, and are only committed to the draft on Save —
 * which is also where the shared line validation runs.
 *
 * Modality, focus trapping and restoration, sizing, direction, and motion all
 * come from the shared Dialog.
 */
export function ReceiptLineDialog({
  open,
  onOpenChange,
  controller,
  invoiceTypeOptions,
  editingLine,
  lineErrorLabel,
  returnFocusRef,
}: ReceiptLineDialogProps) {
  const { t, dir, isRtl } = useFactoryTranslation();
  // Seeded once per mount. The parent remounts this component on every open
  // (via `key`), so a cancelled edit leaves the draft untouched without
  // needing an effect to re-seed.
  const [lines, setLines] = React.useState<ReceiptLineInput[]>(() =>
    editingLine ? [{ ...editingLine }] : [blankReceiptLine()],
  );
  const [attempted, setAttempted] = React.useState(false);
  const contentRef = React.useRef<HTMLDivElement>(null);

  const isEditing = editingLine !== null;

  // Reuse the shared line rules rather than re-deriving validation here.
  const details = React.useMemo(
    () => detailLines(lines, controller.lookups.skus),
    [lines, controller.lookups.skus],
  );
  const invalid = details.some((detail) => detail.errors.length > 0);
  // Cash is paid on the spot: no terms, no due date.
  const isPostponed = controller.draft.invoiceType.startsWith("postponed");

  function patchLine(id: string, patch: Partial<ReceiptLineInput>) {
    setLines((current) =>
      current.map((line) => {
        if (line.id !== id) return line;
        const next = { ...line, ...patch };
        if (patch.skuId) {
          const sku = controller.lookups.skus.find((item) => item.id === patch.skuId);
          // `perishable` decides whether expiry is *required*, never whether it may be
          // entered — it is a name-keyword guess, and discarding a typed expiry on a
          // wrong guess loses the date FEFO issues by, with nothing on screen to say so.
          next.perishable = sku?.perishable ?? false;
        }
        return next;
      }),
    );
  }

  function save() {
    setAttempted(true);
    if (invalid) return;
    controller.upsertLines(lines);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={contentRef}
        size="xl"
        dir={dir}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          requestAnimationFrame(() => {
            if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
          });
        }}
        className="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:p-0"
      >
        <DialogHeader className="shrink-0 flex-col items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 text-start sm:px-5 sm:py-4">
          <DialogTitle className="font-heading text-base font-semibold leading-tight">
            {isEditing ? t("goodsReceipts.editReceiptLine") : t("goodsReceipts.addNewLine")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t("goodsReceipts.captureSupplierInvoiceThenLines")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5" tabIndex={0}>
          <section aria-labelledby="receipt-supplier-section" className="space-y-3">
            <div className="flex items-center gap-2">
              <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
              <h3 id="receipt-supplier-section" className="text-sm font-semibold text-foreground">
                {t("goodsReceipts.supplierInvoice")}
              </h3>
            </div>

            <FormGrid columns={3}>
              <FieldBlock label={t("goodsReceipts.supplierDropdown")} required>
                <SearchableIdCombobox
                  value={controller.draft.supplierId}
                  options={controller.lookups.suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))}
                  onValueChange={controller.setSupplierId}
                  className="w-full"
                  placeholder={t("goodsReceipts.selectSupplier")}
                  ariaLabel={t("goodsReceipts.supplierDropdown")}
                  emptyLabel={t("goodsReceipts.noSuppliersFound")}
                />
              </FieldBlock>

              <FieldBlock label={t("goodsReceipts.receivingLocation")} required>
                <Select value={controller.draft.locationId} onValueChange={controller.setLocationId}>
                  <SelectTrigger aria-label={t("goodsReceipts.receivingLocation")}>
                    <SelectValue placeholder={t("goodsReceipts.selectReceivingLocation")} />
                  </SelectTrigger>
                  <SelectContent>
                    {controller.lookups.receivingLocations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.code} - {isRtl ? location.nameAr : location.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldBlock>

              <FieldBlock label={t("goodsReceipts.invoiceNumber")}>
                <Input
                  value={controller.draft.invoiceNumber}
                  onChange={(event) => controller.setInvoiceNumber(event.target.value)}
                  placeholder={t("goodsReceipts.invoiceNumberPlaceholder")}
                  aria-label={t("goodsReceipts.invoiceNumber")}
                  className="font-mono"
                  dir="ltr"
                />
              </FieldBlock>

              <FieldBlock label={t("goodsReceipts.invoiceDate")} required>
                <DatePicker
                  value={controller.draft.invoiceDate}
                  onChange={controller.setInvoiceDate}
                  placeholder={t("goodsReceipts.selectInvoiceDate")}
                  maxValue={new Date().toISOString().slice(0, 10)}
                  dir={dir}
                />
              </FieldBlock>

              <FieldBlock label={t("goodsReceipts.invoiceType")} required>
                <Select
                  value={controller.draft.invoiceType}
                  onValueChange={(value) => controller.setInvoiceType(value as typeof controller.draft.invoiceType)}
                >
                  <SelectTrigger aria-label={t("goodsReceipts.invoiceType")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {invoiceTypeOptions.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldBlock>

              {isPostponed ? (
                <FieldBlock label={t("goodsReceipts.paymentTerms")}>
                  <Select
                    value={controller.draft.paymentTerms}
                    onValueChange={(value) => controller.setPaymentTerms(value as typeof controller.draft.paymentTerms)}
                  >
                    <SelectTrigger aria-label={t("goodsReceipts.paymentTerms")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="net-30">{t("goodsReceipts.net30")}</SelectItem>
                      <SelectItem value="net-60">{t("goodsReceipts.net60")}</SelectItem>
                      <SelectItem value="custom">{t("goodsReceipts.customDueDate")}</SelectItem>
                    </SelectContent>
                  </Select>
                </FieldBlock>
              ) : null}

              {isPostponed ? (
                <FieldBlock label={t("goodsReceipts.dueDate")} required>
                  <DatePicker
                    value={controller.draft.dueDate}
                    onChange={controller.setDueDate}
                    placeholder={t("goodsReceipts.selectDueDate")}
                    dir={dir}
                  />
                </FieldBlock>
              ) : null}

              <FieldBlock label={t("goodsReceipts.invoiceAttachmentUpload")}>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    aria-label={t("goodsReceipts.invoiceAttachmentUpload")}
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(event) => controller.setAttachment(event.target.files?.[0] ?? null)}
                  />
                  <Upload aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                </div>
                {controller.draft.attachmentError ? (
                  <FieldError message={t("goodsReceipts.uploadFailure")} />
                ) : null}
              </FieldBlock>
            </FormGrid>
          </section>

          <section aria-labelledby="receipt-lines-section" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PackagePlus aria-hidden="true" className="size-4 text-muted-foreground" />
                <h3 id="receipt-lines-section" className="text-sm font-semibold text-foreground">
                  {t("goodsReceipts.receiptLines")}
                </h3>
              </div>
              {!isEditing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setLines((current) => [...current, blankReceiptLine()])}
                >
                  <Plus aria-hidden="true" className="size-3.5" />
                  {t("goodsReceipts.addLine")}
                </Button>
              ) : null}
            </div>

            <ul className="space-y-3">
              {details.map(({ line, lineTotal, errors }, index) => (
                <li
                  key={line.id}
                  data-slot="receipt-line-editor"
                  className="rounded-lg border border-border bg-card p-3 sm:p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("goodsReceipts.lineNumber", { number: index + 1 })}
                    </p>
                    {!isEditing && lines.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("goodsReceipts.removeLine")}
                        onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>

                  <FormGrid columns={2}>
                    <FieldBlock label={t("goodsReceipts.skuDropdown")} required>
                      <SearchableIdCombobox
                        value={line.skuId}
                        options={controller.lookups.skus.map((item) => ({
                          value: item.id,
                          label: `${item.code} - ${isRtl ? item.nameAr ?? item.name : item.nameEn ?? item.name}`,
                        }))}
                        onValueChange={(skuId) => patchLine(line.id, { skuId })}
                        className="w-full"
                        placeholder={t("goodsReceipts.chooseSku")}
                        ariaLabel={t("goodsReceipts.skuDropdown")}
                        emptyLabel={t("goodsReceipts.noSkusFound")}
                      />
                    </FieldBlock>

                    <FieldBlock label={t("goodsReceipts.quantityInGrams")} required>
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        dir="ltr"
                        className="font-mono"
                        aria-label={t("goodsReceipts.quantityInGrams")}
                        value={line.quantityGrams}
                        onChange={(event) => patchLine(line.id, { quantityGrams: event.target.value })}
                      />
                    </FieldBlock>

                    <FieldBlock label={t("goodsReceipts.unitPricePerGram")} required>
                      <Input
                        type="number"
                        min="0"
                        step="0.001"
                        dir="ltr"
                        className="font-mono"
                        aria-label={t("goodsReceipts.unitPricePerGram")}
                        value={line.unitPrice}
                        onChange={(event) => patchLine(line.id, { unitPrice: event.target.value })}
                      />
                    </FieldBlock>

                    <FieldBlock label={t("goodsReceipts.expiryDate")} required={line.perishable}>
                      <DatePicker
                        value={line.expiryDate}
                        onChange={(value) => patchLine(line.id, { expiryDate: value })}
                        placeholder={t("goodsReceipts.selectExpiry")}
                        dir={dir}
                      />
                    </FieldBlock>
                  </FormGrid>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <p className="text-xs text-muted-foreground">
                      {t("goodsReceipts.lineTotal")}:{" "}
                      <span className="font-mono font-semibold tabular-nums text-foreground">
                        {formatMoney(lineTotal)}
                      </span>
                    </p>
                    {attempted && errors.length > 0 ? (
                      <FieldError message={errors.map(lineErrorLabel).join(" · ")} />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("goodsReceipts.cancel")}
          </Button>
          <Button type="button" className="gap-1.5" onClick={save} disabled={controller.loading}>
            {controller.loading ? <Spinner className="size-3.5" /> : <Save aria-hidden="true" className="size-3.5" />}
            {t("goodsReceipts.save")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
