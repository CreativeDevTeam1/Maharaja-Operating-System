"use client";

import * as React from "react";
import { FileText, PackagePlus, Save, Trash2, Upload, X } from "lucide-react";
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
import { blankReceiptLine, type ReceiptDraftController } from "../application/use-receipt-draft";
import { detailLines } from "../domain/calculations";
import { displayReceiptQuantity, formatMoney, receiptEntryQuantity, receiptEntryUnit } from "../domain/formatting";
import type { LineErrorKey, ReceiptLineInput } from "../domain/types";
import { SearchableIdCombobox } from "./searchable-id-combobox";

export type ReceiptLineDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  controller: ReceiptDraftController;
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
  editingLine,
  lineErrorLabel,
  returnFocusRef,
}: ReceiptLineDialogProps) {
  const { t, dir, isRtl, language } = useFactoryTranslation();
  // Seeded once per mount. The parent remounts this component on every open
  // (via `key`), so a cancelled edit leaves the draft untouched without
  // needing an effect to re-seed.
  const [lines, setLines] = React.useState<ReceiptLineInput[]>(() =>
    editingLine ? [{ ...editingLine }] : [blankReceiptLine()],
  );
  const [attempted, setAttempted] = React.useState(false);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const receivingLocation = controller.lookups.receivingLocations[0];

  const isEditing = editingLine !== null;

  function lineUnit(line: ReceiptLineInput) {
    const unit = controller.lookups.skus.find((sku) => sku.id === line.skuId)?.unitOfMeasure ?? t("goodsReceipts.unit");
    return receiptEntryUnit(unit, language === "ar" ? "ar" : "en");
  }

  function lineStorageUnit(line: ReceiptLineInput) {
    return controller.lookups.skus.find((sku) => sku.id === line.skuId)?.unitOfMeasure ?? "g";
  }

  // Reuse the shared line rules rather than re-deriving validation here.
  const details = React.useMemo(
    () => detailLines(lines, controller.lookups.skus),
    [lines, controller.lookups.skus],
  );
  const invalid = details.some((detail) => detail.errors.length > 0);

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

  function addBlankLineAndFocusSku() {
    setLines((current) => [...current, blankReceiptLine()]);
    requestAnimationFrame(() => {
      const skuPickers = contentRef.current?.querySelectorAll<HTMLElement>(
        '[data-slot="receipt-line-editor"] [role="combobox"]',
      );
      skuPickers?.item(skuPickers.length - 1).focus();
    });
  }

  function canAddNextLine(index: number, errors: LineErrorKey[]) {
    return !isEditing && index === lines.length - 1 && errors.length === 0;
  }

  function isEnterToAddTarget(target: EventTarget) {
    if (target instanceof HTMLInputElement) {
      return target.getAttribute("role") !== "combobox";
    }
    return target instanceof HTMLButtonElement && target.getAttribute("role") === "combobox";
  }

  function addNextLineOnEnter(
    event: React.KeyboardEvent<HTMLLIElement>,
    index: number,
    errors: LineErrorKey[],
  ) {
    if (
      event.key !== "Enter" ||
      isEditing ||
      index !== lines.length - 1 ||
      errors.length > 0 ||
      !isEnterToAddTarget(event.target)
    ) return;

    event.preventDefault();
    addBlankLineAndFocusSku();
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
                <Input
                  value={receivingLocation ? `${receivingLocation.code} - ${isRtl ? receivingLocation.nameAr : receivingLocation.nameEn}` : ""}
                  aria-label={t("goodsReceipts.receivingLocation")}
                  className="bg-muted font-medium"
                  dir={dir}
                  readOnly
                />
              </FieldBlock>

              <FieldBlock label={t("goodsReceipts.invoiceNumber")}>
                <Input
                  value={controller.draft.invoiceNumber}
                  onChange={(event) => controller.setInvoiceNumber(event.target.value)}
                  placeholder={t("goodsReceipts.invoiceNumberPlaceholder")}
                  aria-label={t("goodsReceipts.invoiceNumber")}
                  className="font-mono tracking-wider"
                  dir="ltr"
                  maxLength={100}
                  autoCapitalize="characters"
                  spellCheck={false}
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
                {/* A file input can't be pre-filled, so after the dialog reopens it reads
                    "no file selected" even though the draft still holds the file. */}
                {controller.draft.attachment ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <FileText aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="min-w-0 truncate" dir="ltr">
                      {controller.draft.attachment.name} · {Math.ceil(controller.draft.attachment.size / 1024)} KB
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={t("Remove attachment", "إزالة المرفق")}
                      onClick={() => controller.setAttachment(null)}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}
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
            </div>

            <ul className="space-y-3">
              {details.map(({ line, lineTotal, errors }, index) => (
                <li
                  key={line.id}
                  data-slot="receipt-line-editor"
                  onKeyDown={(event) => addNextLineOnEnter(event, index, errors)}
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

                    <FieldBlock label={t("goodsReceipts.quantityWithUnit", { unit: lineUnit(line) })} required>
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        dir="ltr"
                        className="font-mono"
                        aria-label={t("goodsReceipts.quantityWithUnit", { unit: lineUnit(line) })}
                        value={displayReceiptQuantity(line.quantityGrams, lineStorageUnit(line))}
                        onChange={(event) => patchLine(line.id, { quantityGrams: receiptEntryQuantity(event.target.value, lineStorageUnit(line)) })}
                      />
                    </FieldBlock>

                    <FieldBlock label={t("goodsReceipts.lineTotal")} required>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        dir="ltr"
                        className="font-mono"
                        aria-label={t("goodsReceipts.lineTotal")}
                        value={line.totalCost || (line.quantityGrams && line.unitPrice ? String(Number(line.quantityGrams) * Number(line.unitPrice)) : "")}
                        onChange={(event) => patchLine(line.id, { totalCost: event.target.value })}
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

                    <FieldBlock label={t("goodsReceipts.paymentType")} required>
                      <Select
                        value={line.paymentType}
                        onValueChange={(value) => patchLine(line.id, { paymentType: value as ReceiptLineInput["paymentType"] })}
                      >
                        <SelectTrigger aria-label={t("goodsReceipts.paymentType")}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">{t("goodsReceipts.cash")}</SelectItem>
                          <SelectItem value="credit">{t("goodsReceipts.credit")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </FieldBlock>

                    {line.paymentType === "credit" ? (
                      <FieldBlock label={t("goodsReceipts.paymentTerms")} required>
                        <Select
                          value={line.paymentTerms === "net-60" ? "net-60" : "net-30"}
                          onValueChange={(value) => patchLine(line.id, { paymentTerms: value as ReceiptLineInput["paymentTerms"] })}
                        >
                          <SelectTrigger aria-label={t("goodsReceipts.paymentTerms")}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="net-30">{t("goodsReceipts.net30")}</SelectItem>
                            <SelectItem value="net-60">{t("goodsReceipts.net60")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </FieldBlock>
                    ) : null}

                    <FieldBlock label={t("goodsReceipts.taxTreatment")} required>
                      <Select
                        value={line.taxTreatment}
                        onValueChange={(value) => {
                          patchLine(line.id, { taxTreatment: value as ReceiptLineInput["taxTreatment"] });
                          if (canAddNextLine(index, errors)) addBlankLineAndFocusSku();
                        }}
                      >
                        <SelectTrigger
                          aria-label={t("goodsReceipts.taxTreatment")}
                          onKeyDown={(event) => {
                            if (event.key !== "Enter" || !canAddNextLine(index, errors)) return;
                            event.preventDefault();
                            event.stopPropagation();
                            addBlankLineAndFocusSku();
                          }}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="taxable">{t("goodsReceipts.taxable")}</SelectItem>
                          <SelectItem value="exempt">{t("goodsReceipts.exempt")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </FieldBlock>

                    {line.taxTreatment === "taxable" ? (
                      <FieldBlock label={t("goodsReceipts.taxRate")} required>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          dir="ltr"
                          value={line.taxRate}
                          onChange={(event) => patchLine(line.id, { taxRate: event.target.value })}
                          aria-label={t("goodsReceipts.taxRate")}
                        />
                      </FieldBlock>
                    ) : null}
                  </FormGrid>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <p className="text-xs text-muted-foreground">
                      {t("goodsReceipts.lineTotalWithTax")}:{" "}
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
