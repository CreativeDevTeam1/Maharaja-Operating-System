"use client";

import * as React from "react";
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
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useReceiptDraft, type InvoiceTypeOption } from "../application/use-receipt-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { BlockingErrorKey, LineErrorKey } from "../domain/types";

export function NewGoodsReceiptPage() {
  const { t, dir } = useFactoryTranslation();
  const controller = useReceiptDraft();

  const invoiceTypeOptions: InvoiceTypeOption[] = React.useMemo(
    () => [
      { value: "cash-tax", label: t("Cash with tax", "نقدي شامل الضريبة") },
      { value: "cash-no-tax", label: t("Cash without tax", "نقدي بدون ضريبة") },
      { value: "postponed-tax", label: t("Postponed with tax", "آجل شامل الضريبة") },
      { value: "postponed-no-tax", label: t("Postponed without tax", "آجل بدون ضريبة") },
    ],
    [t],
  );

  const blockingErrorLabel = React.useCallback(
    (key: BlockingErrorKey) => {
      const labels: Record<BlockingErrorKey, string> = {
        "Missing invoice attachment": t("Missing invoice attachment", "مرفق الفاتورة غير موجود"),
        "Expiry missing for perishable SKU": t("Expiry missing for perishable SKU", "تاريخ الصلاحية غير موجود لصنف قابل للتلف"),
        "Duplicate invoice": t("Duplicate invoice", "فاتورة مكررة"),
        "Invalid supplier/SKU": t("Invalid supplier/SKU", "مورد أو صنف غير صالح"),
        "Quantity less than or equal to zero": t("Quantity less than or equal to zero", "الكمية أقل من أو تساوي صفر"),
        "Upload failure": t("Upload failure", "فشل رفع المرفق"),
        "Finance export failure warning": t("Finance export failure warning", "تحذير فشل الإرسال إلى المالية"),
      };
      return labels[key];
    },
    [t],
  );

  const lineErrorLabel = React.useCallback(
    (key: LineErrorKey) => {
      const labels: Record<LineErrorKey, string> = {
        "SKU required": t("SKU required", "الصنف مطلوب"),
        "Inactive SKU": t("Inactive SKU", "الصنف غير نشط"),
        "Quantity must be greater than zero": t("Quantity must be greater than zero", "يجب أن تكون الكمية أكبر من صفر"),
        "Unit price must be greater than zero": t("Unit price must be greater than zero", "يجب أن يكون سعر الوحدة أكبر من صفر"),
        "Expiry required": t("Expiry required", "تاريخ الصلاحية مطلوب"),
      };
      return labels[key];
    },
    [t],
  );

  const isPostponed = controller.draft.invoiceType.startsWith("postponed");

  async function handleSave() {
    const result = await controller.save(invoiceTypeOptions);
    if (result) {
      window.location.href = "/dashboard/inventory/goods-receipts/saved";
    }
  }

  return (
    <PageContainer>
      <PageHeader
        icon={PackageCheck}
        iconTone="success"
        title={t("New Goods Receipt", "استلام بضاعة جديد")}
        description={t("Record supplier-delivered stock into Main Inventory.", "تسجيل المخزون الذي تم توريده من الموردين إلى المخزن الرئيسي.")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">{t("Cancel", "إلغاء")}</a>
            </Button>
            <Button size="sm" className="gap-1.5" onClick={handleSave} disabled={controller.saving}>
              {controller.saving ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}
              {t("Save Receipt", "حفظ الاستلام")}
            </Button>
          </>
        }
      />

      {controller.validated && controller.blockingErrors.length > 0 ? (
        <StatusBanner
          tone="danger"
          title={t("Receipt cannot be saved", "لا يمكن حفظ الاستلام")}
          description={Array.from(new Set(controller.blockingErrors)).map(blockingErrorLabel).join(", ")}
        />
      ) : null}

      {controller.financeWarning ? (
        <StatusBanner
          tone="warning"
          icon={AlertTriangle}
          title={t("Finance export failure warning", "تحذير فشل الإرسال إلى المالية")}
          description={t(
            "High-value receipts are saved, then queued for Finance retry if the push times out.",
            "يتم حفظ الاستلامات عالية القيمة ثم وضعها في قائمة إعادة المحاولة المالية إذا انتهت مهلة الإرسال.",
          )}
        />
      ) : null}

      <SectionCard
        icon={FileText}
        title={t("Supplier & Invoice", "المورد والفاتورة")}
        description={t(
          "Supplier, invoice classification, terms, due date, and source document.",
          "المورد، نوع الفاتورة، شروط الدفع، تاريخ الاستحقاق، ومستند الفاتورة.",
        )}
      >
        <FormGrid columns={3}>
          <FieldBlock label={t("Supplier dropdown", "قائمة المورد")} required>
            <Select value={controller.draft.supplierId} onValueChange={controller.setSupplierId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("Select supplier", "اختر المورد")} />
              </SelectTrigger>
              <SelectContent>
                {controller.lookups.suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldBlock>

          <FieldBlock label={t("Invoice number", "رقم الفاتورة")} required>
            <Input
              value={controller.draft.invoiceNumber}
              onChange={(event) => controller.setInvoiceNumber(event.target.value)}
              className="font-mono"
              dir="ltr"
            />
          </FieldBlock>

          <FieldBlock label={t("Invoice type", "نوع الفاتورة")} required>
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

          <FieldBlock label={t("Payment terms", "شروط الدفع")}>
            <Select value={controller.draft.paymentTerms} onValueChange={(value) => controller.setPaymentTerms(value as typeof controller.draft.paymentTerms)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="net-30">{t("Net 30", "صافي 30")}</SelectItem>
                <SelectItem value="net-60">{t("Net 60", "صافي 60")}</SelectItem>
                <SelectItem value="custom">{t("Custom due date", "تاريخ استحقاق مخصص")}</SelectItem>
              </SelectContent>
            </Select>
          </FieldBlock>

          {isPostponed ? (
            <FieldBlock label={t("Due date", "تاريخ الاستحقاق")} required>
              <DatePicker
                value={controller.draft.dueDate}
                onChange={controller.setDueDate}
                placeholder={t("Select due date", "اختر تاريخ الاستحقاق")}
                dir={dir}
              />
            </FieldBlock>
          ) : null}

          <FieldBlock label={t("Invoice attachment upload", "رفع مرفق الفاتورة")} required>
            <div className="flex items-center gap-2">
              <Input
                type="file"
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
        title={t("Receipt Lines", "أسطر الاستلام")}
        description={t("Editable supplier stock lines. Quantities are recorded in grams.", "أسطر مخزون قابلة للتعديل من المورد. يتم تسجيل الكميات بالجرام.")}
        headerActions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => controller.setValidated(true)}>
              <ShieldCheck className="size-3.5" />
              {t("Validate lines", "تحقق من الأسطر")}
            </Button>
            <Button size="sm" className="gap-1.5" onClick={controller.addLine}>
              <Plus className="size-3.5" />
              {t("Add line", "إضافة سطر")}
            </Button>
          </>
        }
        contentPadding="bare"
      >
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-52 ps-4">{t("SKU dropdown", "قائمة الصنف")}</TableHead>
                <TableHead className="min-w-32">{t("Quantity in grams", "الكمية بالجرام")}</TableHead>
                <TableHead className="min-w-36">{t("Unit price per gram", "سعر الجرام")}</TableHead>
                <TableHead className="min-w-36">{t("Expiry date", "تاريخ الصلاحية")}</TableHead>
                <TableHead className="min-w-32">{t("Perishable indicator", "قابل للتلف")}</TableHead>
                <TableHead className="min-w-28">{t("Line total", "إجمالي السطر")}</TableHead>
                <TableHead className="min-w-36">{t("Validation status", "حالة التحقق")}</TableHead>
                <StickyActionsHead minWidth="4rem" className="text-end">{t("Remove", "حذف")}</StickyActionsHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {controller.details.map(({ line, sku, lineTotal, errors }) => (
                <TableRow key={line.id}>
                  <TableCell className="ps-4">
                    <Select value={line.skuId} onValueChange={(value) => controller.updateLine(line.id, { skuId: value })}>
                      <SelectTrigger className="h-8 w-full">
                        <SelectValue placeholder={t("Choose SKU", "اختر الصنف")} />
                      </SelectTrigger>
                      <SelectContent>
                        {controller.lookups.skus.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.code} - {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      step="1"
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
                      placeholder={t("Select expiry", "اختر الصلاحية")}
                      disabled={!line.perishable}
                      dir={dir}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={line.perishable}
                        onCheckedChange={(checked) =>
                          controller.updateLine(line.id, { perishable: checked, expiryDate: checked ? line.expiryDate : "" })
                        }
                      />
                      <span className="text-xs text-muted-foreground">{line.perishable ? t("Perishable", "قابل للتلف") : t("No", "لا")}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(lineTotal)}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px]",
                        errors.length
                          ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                          : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                      )}
                    >
                      {errors.length ? lineErrorLabel(errors[0]) : sku?.isActive ? t("Valid", "صالح") : t("Pending", "معلق")}
                    </Badge>
                  </TableCell>
                  <StickyActionsCell contentAlign="end">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => controller.removeLine(line.id)}
                      disabled={controller.draft.lines.length === 1}
                      aria-label={t("Remove line", "حذف السطر")}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </StickyActionsCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>

      <SectionCard
        icon={CircleDollarSign}
        title={t("Cost & Stock Preview", "معاينة التكلفة والمخزون")}
        description={t(
          "Calculated before save from the receipt lines and current WAC.",
          "يتم الحساب قبل الحفظ من أسطر الاستلام ومتوسط التكلفة المرجح الحالي.",
        )}
        contentClassName="space-y-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [t("Total received quantity", "إجمالي الكمية المستلمة"), formatGrams(controller.totals.totalQuantity)],
            [t("Total receipt value", "إجمالي قيمة الاستلام"), formatMoney(controller.totals.totalValue)],
            [t("Current WAC", "متوسط التكلفة الحالي"), formatMoney(controller.totals.currentWac)],
            [t("New estimated WAC", "متوسط التكلفة المتوقع"), formatMoney(controller.totals.newEstimatedWac)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-border/60 p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-foreground">{value}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className={cn("rounded-md border p-3", controller.totals.wacSpike ? "border-yellow-500/30 bg-yellow-500/[0.06]" : "border-border/60")}>
            <div className="flex items-start gap-2">
              <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", controller.totals.wacSpike ? "text-yellow-700 dark:text-yellow-400" : "text-muted-foreground")} />
              <div>
                <p className="text-sm font-medium">
                  {t("WAC price spike warning if over threshold", "تحذير ارتفاع متوسط التكلفة عند تجاوز الحد")}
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
                <p className="text-sm font-medium">{t("Batch creation preview", "معاينة إنشاء الدفعات")}</p>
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
        title={t("Save Result", "نتيجة الحفظ")}
        description={t("Returned system result after the receipt save is accepted.", "نتيجة النظام بعد قبول حفظ الاستلام.")}
      >
        {controller.saveResult ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [t("PurchaseInvoice ID", "رقم فاتورة الشراء"), controller.saveResult.purchaseInvoiceId],
              [t("Updated stock", "المخزون بعد التحديث"), formatGrams(controller.totals.currentStockQty + controller.totals.totalQuantity)],
              [t("Recalculated WAC", "متوسط التكلفة بعد إعادة الحساب"), formatMoney(controller.totals.newEstimatedWac)],
              [
                t("Financial push status", "حالة الإرسال إلى المالية"),
                controller.saveResult.financialPushStatus === "Pushed" ? t("Pushed", "تم الإرسال") : t("Queued retry", "في قائمة إعادة المحاولة"),
              ],
              [t("Audit reference", "مرجع التدقيق"), controller.saveResult.auditReference],
              [t("Attachment metadata", "بيانات المرفق"), controller.saveResult.uploadedInvoiceAttachment],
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
            {t(
              "Save the draft to see IDs, recalculated stock, WAC, finance export, and attachment metadata.",
              "احفظ المسودة لعرض الأرقام المرجعية والمخزون المحدث ومتوسط التكلفة وحالة الإرسال المالي وبيانات المرفق.",
            )}
          </div>
        )}
      </SectionCard>
    </PageContainer>
  );
}
