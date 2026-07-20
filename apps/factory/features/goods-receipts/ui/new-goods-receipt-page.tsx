"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarClock,
  CircleDollarSign,
  FileCheck2,
  FileText,
  PackageCheck,
  PackagePlus,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Badge,
  Button,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  DatePicker,
  FieldBlock,
  FormGrid,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  TableActionButton,
  UnsavedChangesGuard,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useReceiptDraft, type InvoiceTypeOption } from "../application/use-receipt-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { BlockingErrorKey, LineErrorKey } from "../domain/types";

type SearchableOption = {
  value: string;
  label: string;
};

function SearchableIdCombobox({
  value,
  options,
  onValueChange,
  placeholder,
  ariaLabel,
  emptyLabel,
  className,
}: {
  value: string;
  options: SearchableOption[];
  onValueChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  emptyLabel: string;
  className?: string;
}) {
  const [query, setQuery] = React.useState("");
  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredOptions = normalizedQuery
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(normalizedQuery))
    : options;

  return (
    <Combobox
      value={value}
      filter={null}
      itemToStringLabel={(optionValue) =>
        options.find((option) => option.value === optionValue)?.label ?? ""
      }
      onInputValueChange={(inputValue) => setQuery(inputValue === selectedLabel ? "" : inputValue)}
      onOpenChange={(open) => {
        if (open) setQuery("");
      }}
      onValueChange={(nextValue) => {
        if (typeof nextValue === "string" && nextValue) onValueChange(nextValue);
        setQuery("");
      }}
    >
      <ComboboxInput className={className} placeholder={placeholder} aria-label={ariaLabel} />
      <ComboboxContent>
        <ComboboxList>
          {filteredOptions.length === 0 ? (
            <div role="status" className="w-full py-2 text-center text-sm text-muted-foreground">
              {emptyLabel}
            </div>
          ) : (
            filteredOptions.map((option) => (
              <ComboboxItem key={option.value} value={option.value}>
                {option.label}
              </ComboboxItem>
            ))
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

export function NewGoodsReceiptPage() {
  const { t, dir, isRtl } = useFactoryTranslation();
  const router = useRouter();
  const controller = useReceiptDraft();

  const invoiceTypeOptions: InvoiceTypeOption[] = React.useMemo(
    () => [
      { value: "cash-tax", label: t("goodsReceipts.cashWithTax") },
      { value: "cash-no-tax", label: t("goodsReceipts.cashWithoutTax") },
      { value: "postponed-tax", label: t("goodsReceipts.postponedWithTax") },
      { value: "postponed-no-tax", label: t("goodsReceipts.postponedWithoutTax") },
    ],
    [t],
  );

  const blockingErrorLabel = React.useCallback(
    (key: BlockingErrorKey) => {
      const labels: Record<BlockingErrorKey, string> = {
        "Missing invoice attachment": t("goodsReceipts.missingInvoiceAttachment"),
        "Expiry missing for perishable SKU": t("goodsReceipts.expiryMissingForPerishableSku"),
        "Invalid supplier/SKU": t("goodsReceipts.invalidSupplierSku"),
        "Quantity less than or equal to zero": t("goodsReceipts.quantityLessThanOrEqualTo"),
        "Upload failure": t("goodsReceipts.uploadFailure"),
        "Finance export failure warning": t("goodsReceipts.financeExportFailureWarning"),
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
        "Unit price must be greater than zero": t("goodsReceipts.unitPriceMustBeGreaterThan"),
        "Expiry required": t("goodsReceipts.expiryRequired"),
      };
      return labels[key];
    },
    [t],
  );

  const isPostponed = controller.draft.invoiceType.startsWith("postponed") || controller.draft.paymentTerms === "custom";

  async function handleSave() {
    const result = await controller.save(invoiceTypeOptions);
    if (result) {
      router.push(`/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(result.purchaseInvoiceId)}`);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        icon={PackageCheck}
        iconTone="success"
        title={t("goodsReceipts.newGoodsReceipt")}
        description={t("goodsReceipts.recordSupplierDeliveredStockIntoMain")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/inventory">{t("goodsReceipts.cancel")}</Link>
            </Button>
            <Button size="sm" className="gap-1.5" onClick={handleSave} disabled={controller.saving}>
              {controller.saving ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}
              {t("goodsReceipts.saveReceipt")}
            </Button>
          </>
        }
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
          icon={AlertTriangle}
          title={t("goodsReceipts.financeExportFailureWarning")}
          description={t("goodsReceipts.highValueReceiptsAreSavedThen")}
        />
      ) : null}

      <SectionCard
        icon={FileText}
        title={t("goodsReceipts.supplierInvoice")}
        description={t("goodsReceipts.supplierInvoiceClassificationTermsDueDate")}
      >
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
              <SelectTrigger className="w-full">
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

          <FieldBlock label={t("goodsReceipts.invoiceDate")} required>
            <DatePicker
              value={controller.draft.invoiceDate}
              onChange={controller.setInvoiceDate}
              placeholder={t("goodsReceipts.selectInvoiceDate")}
              dir={dir}
            />
          </FieldBlock>

          <FieldBlock label={t("goodsReceipts.invoiceType")} required>
            <Select value={controller.draft.invoiceType} onValueChange={(value) => controller.setInvoiceType(value as typeof controller.draft.invoiceType)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {invoiceTypeOptions.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldBlock>

          <FieldBlock label={t("goodsReceipts.paymentTerms")}>
            <Select value={controller.draft.paymentTerms} onValueChange={(value) => controller.setPaymentTerms(value as typeof controller.draft.paymentTerms)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="net-30">{t("goodsReceipts.net30")}</SelectItem>
                <SelectItem value="net-60">{t("goodsReceipts.net60")}</SelectItem>
                <SelectItem value="custom">{t("goodsReceipts.customDueDate")}</SelectItem>
              </SelectContent>
            </Select>
          </FieldBlock>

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
              <Upload className="size-4 shrink-0 text-muted-foreground" />
            </div>
            {controller.draft.attachmentError ? (
              <p className="text-xs font-medium text-destructive">{blockingErrorLabel("Upload failure")}</p>
            ) : null}
          </FieldBlock>
        </FormGrid>
      </SectionCard>

      <SectionCard
        icon={PackagePlus}
        title={t("goodsReceipts.receiptLines")}
        description={t("goodsReceipts.editableSupplierStockLinesQuantitiesAre")}
        headerActions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => controller.setValidated(true)}>
              <ShieldCheck className="size-3.5" />
              {t("goodsReceipts.validateLines")}
            </Button>
            <Button size="sm" className="gap-1.5" onClick={controller.addLine}>
              <Plus className="size-3.5" />
              {t("goodsReceipts.addLine")}
            </Button>
          </>
        }
        contentPadding="bare"
      >
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-52 ps-4">{t("goodsReceipts.skuDropdown")}</TableHead>
                <TableHead className="min-w-32">{t("goodsReceipts.quantityInGrams")}</TableHead>
                <TableHead className="min-w-36">{t("goodsReceipts.unitPricePerGram")}</TableHead>
                <TableHead className="min-w-36">{t("goodsReceipts.expiryDate")}</TableHead>
                <TableHead className="min-w-32">{t("goodsReceipts.perishableIndicator")}</TableHead>
                <TableHead className="min-w-28">{t("goodsReceipts.lineTotal")}</TableHead>
                <TableHead className="min-w-36">{t("goodsReceipts.validationStatus")}</TableHead>
                <StickyActionsHead minWidth="4rem" className="text-end">{t("goodsReceipts.remove")}</StickyActionsHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {controller.details.map(({ line, sku, lineTotal, errors }) => (
                <TableRow key={line.id}>
                  <TableCell className="ps-4">
                    <SearchableIdCombobox
                      value={line.skuId}
                      options={controller.lookups.skus.map((item) => ({
                        value: item.id,
                        label: `${item.code} - ${item.name}`,
                      }))}
                      onValueChange={(skuId) => controller.updateLine(line.id, { skuId })}
                      className="h-8 w-full"
                      placeholder={t("goodsReceipts.chooseSku")}
                      ariaLabel={t("goodsReceipts.skuDropdown")}
                      emptyLabel={t("goodsReceipts.noSkusFound")}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      aria-label={t("goodsReceipts.quantityInGrams")}
                      value={line.quantityGrams}
                      onChange={(event) => controller.updateLine(line.id, { quantityGrams: event.target.value })}
                      className="h-8 font-mono"
                      dir="ltr"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      step="0.001"
                      aria-label={t("goodsReceipts.unitPricePerGram")}
                      value={line.unitPrice}
                      onChange={(event) => controller.updateLine(line.id, { unitPrice: event.target.value })}
                      className="h-8 font-mono"
                      dir="ltr"
                    />
                  </TableCell>
                  <TableCell>
                    <DatePicker
                      value={line.expiryDate}
                      onChange={(value) => controller.updateLine(line.id, { expiryDate: value })}
                      placeholder={t("goodsReceipts.selectExpiry")}
                      disabled={!line.perishable}
                      dir={dir}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        aria-label={t("goodsReceipts.perishableIndicator")}
                        checked={line.perishable}
                        onCheckedChange={(checked) =>
                          controller.updateLine(line.id, { perishable: checked, expiryDate: checked ? line.expiryDate : "" })
                        }
                      />
                      <span className="text-xs text-muted-foreground">{line.perishable ? t("goodsReceipts.perishable") : t("goodsReceipts.no")}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(lineTotal)}</TableCell>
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
                      {errors.length ? lineErrorLabel(errors[0]) : sku?.isActive ? t("goodsReceipts.valid") : t("goodsReceipts.pending")}
                    </Badge>
                  </TableCell>
                  <StickyActionsCell>
                    <TableActionButton
                      variant="destructive"
                      onClick={() => controller.removeLine(line.id)}
                      disabled={controller.draft.lines.length === 1}
                      label={t("goodsReceipts.removeLine")}
                    >
                      <Trash2 className="size-3" />
                    </TableActionButton>
                  </StickyActionsCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>

      <SectionCard
        icon={CircleDollarSign}
        title={t("goodsReceipts.costStockPreview")}
        description={t("goodsReceipts.calculatedBeforeSaveFromTheReceipt")}
        contentClassName="space-y-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [t("goodsReceipts.totalReceivedQuantity"), formatGrams(controller.totals.totalQuantity)],
            [t("goodsReceipts.totalReceiptValue"), formatMoney(controller.totals.totalValue)],
            [t("goodsReceipts.currentWac"), formatMoney(controller.totals.currentWac, 4)],
            [t("goodsReceipts.newEstimatedWac"), formatMoney(controller.totals.newEstimatedWac, 4)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-border/60 p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-foreground">{value}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className={cn("rounded-md border p-3", controller.totals.wacSpike ? "border-warning/30 bg-warning/[0.06]" : "border-border/60")}>
            <div className="flex items-start gap-2">
              <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", controller.totals.wacSpike ? "text-warning-foreground dark:text-warning-foreground" : "text-muted-foreground")} />
              <div>
                <p className="text-sm font-medium">
                  {t("goodsReceipts.wacPriceSpikeWarningIfOver")}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {controller.totals.wacSpike
                    ? t(
                        `Estimated WAC moves ${controller.totals.wacChange.toFixed(1)}%, above the 10% threshold.`,
                        `تغير متوسط التكلفة المتوقع ${controller.totals.wacChange.toFixed(1)}%، وهو أعلى من حد 10%.`,
                      )
                    : t(
                        `Estimated WAC movement is ${controller.totals.wacChange.toFixed(1)}%, within threshold.`,
                        `تغير متوسط التكلفة المتوقع ${controller.totals.wacChange.toFixed(1)}%، وهو ضمن الحد.`,
                      )}
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-md border border-border/60 p-3">
            <div className="flex items-start gap-2">
              <BadgeCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">{t("goodsReceipts.batchCreationPreview")}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t(
                    `${controller.details.length} inventory batch${controller.details.length === 1 ? "" : "es"} will be created in Main Inventory.`,
                    `سيتم إنشاء ${controller.details.length} دفعة مخزون في المخزن الرئيسي.`,
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        icon={FileCheck2}
        title={t("goodsReceipts.saveResult")}
        description={t("goodsReceipts.returnedSystemResultAfterTheReceipt")}
      >
        {controller.saveResult ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [t("goodsReceipts.purchaseinvoiceId"), controller.saveResult.purchaseInvoiceId],
              [t("goodsReceipts.updatedStock"), formatGrams(controller.totals.currentStockQty + controller.totals.totalQuantity)],
              [t("goodsReceipts.recalculatedWac"), formatMoney(controller.totals.newEstimatedWac, 4)],
              [
                t("goodsReceipts.financialPushStatus"),
                controller.saveResult.financialPushStatus === "Pushed" ? t("goodsReceipts.pushed") : t("goodsReceipts.queuedRetry"),
              ],
              [t("goodsReceipts.auditReference"), controller.saveResult.auditReference],
              [t("goodsReceipts.attachmentMetadata"), controller.saveResult.uploadedInvoiceAttachment],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border border-border bg-background p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1.5 break-words font-mono text-xs font-semibold text-foreground">{value}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
            <CalendarClock className="size-4" />
            {t("goodsReceipts.saveTheDraftToSeeIds")}
          </div>
        )}
      </SectionCard>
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
