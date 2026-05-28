"use client";

import * as React from "react";
import {
  AlertCircle,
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
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useReceiptDraft, type InvoiceTypeOption } from "../application/use-receipt-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { BlockingErrorKey, LineErrorKey } from "../domain/types";
import { DatePicker } from "./shared/date-picker";
import { FieldBlock } from "./shared/field-block";
import { ValidationPanel } from "./validation-panel";

export function NewGoodsReceiptPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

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
        "Finance push failure warning": t("Finance push failure warning", "تحذير فشل الإرسال إلى المالية"),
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
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-green-500/10 ring-1 ring-green-500/20">
            <PackageCheck className="size-5 text-green-700 dark:text-green-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("New Goods Receipt", "استلام بضاعة جديد")}</h1>
              <Badge variant="outline" className="border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400">
                {t("Draft", "مسودة")}
              </Badge>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                {t("Main Inventory", "المخزن الرئيسي")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Record supplier-delivered stock into Main Inventory.", "تسجيل المخزون الذي تم توريده من الموردين إلى المخزن الرئيسي.")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">{t("Cancel", "إلغاء")}</a>
          </Button>
          <Button size="sm" className="gap-1.5" onClick={handleSave} disabled={controller.saving}>
            {controller.saving ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}
            {t("Save Receipt", "حفظ الاستلام")}
          </Button>
        </div>
      </div>

      {controller.validated && controller.blockingErrors.length > 0 ? (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Receipt cannot be saved", "لا يمكن حفظ الاستلام")}</AlertTitle>
          <AlertDescription>{Array.from(new Set(controller.blockingErrors)).map(blockingErrorLabel).join(", ")}</AlertDescription>
        </Alert>
      ) : null}

      {controller.financeWarning ? (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <AlertTriangle className="size-4" />
          <AlertTitle>{t("Finance push failure warning", "تحذير فشل الإرسال إلى المالية")}</AlertTitle>
          <AlertDescription>
            {t(
              "High-value receipts are saved, then queued for Finance retry if the push times out.",
              "يتم حفظ الاستلامات عالية القيمة ثم وضعها في قائمة إعادة المحاولة المالية إذا انتهت مهلة الإرسال.",
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <FileText className="size-4 text-muted-foreground" />
                {t("Supplier & Invoice", "المورد والفاتورة")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  "Supplier, invoice classification, terms, due date, and source document.",
                  "المورد، نوع الفاتورة، شروط الدفع، تاريخ الاستحقاق، ومستند الفاتورة.",
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                      dir={isRtl ? "rtl" : "ltr"}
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
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                    <PackagePlus className="size-4 text-muted-foreground" />
                    {t("Receipt Lines", "أسطر الاستلام")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t("Editable supplier stock lines. Quantities are recorded in grams.", "أسطر مخزون قابلة للتعديل من المورد. يتم تسجيل الكميات بالجرام.")}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => controller.setValidated(true)}>
                    <ShieldCheck className="size-3.5" />
                    {t("Validate lines", "تحقق من الأسطر")}
                  </Button>
                  <Button size="sm" className="gap-1.5" onClick={controller.addLine}>
                    <Plus className="size-3.5" />
                    {t("Add line", "إضافة سطر")}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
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
                      <TableHead className="sticky end-0 z-20 w-16 bg-card pe-4 text-end shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        {t("Remove", "حذف")}
                      </TableHead>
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
                            dir={isRtl ? "rtl" : "ltr"}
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
                        <TableCell className="sticky end-0 z-10 bg-card pe-4 text-end shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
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
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <CircleDollarSign className="size-4 text-muted-foreground" />
                {t("Cost & Stock Preview", "معاينة التكلفة والمخزون")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  "Calculated before save from the receipt lines and current WAC.",
                  "يتم الحساب قبل الحفظ من أسطر الاستلام ومتوسط التكلفة المرجح الحالي.",
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  [t("Total received quantity", "إجمالي الكمية المستلمة"), formatGrams(controller.totals.totalQuantity)],
                  [t("Total receipt value", "إجمالي قيمة الاستلام"), formatMoney(controller.totals.totalValue)],
                  [t("Current WAC", "متوسط التكلفة الحالي"), formatMoney(controller.totals.currentWac)],
                  [t("New estimated WAC", "متوسط التكلفة المتوقع"), formatMoney(controller.totals.newEstimatedWac)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md border border-border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-foreground">{value}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <div className={cn("rounded-md border p-3", controller.totals.wacSpike ? "border-yellow-500/30 bg-yellow-500/[0.06]" : "border-border bg-muted/30")}>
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
                <div className="rounded-md border border-border bg-muted/30 p-3">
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <FileCheck2 className="size-4 text-muted-foreground" />
                {t("Save Result", "نتيجة الحفظ")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Returned system result after the receipt save is accepted.", "نتيجة النظام بعد قبول حفظ الاستلام.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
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
                    "Save the draft to see IDs, recalculated stock, WAC, finance push, and attachment metadata.",
                    "احفظ المسودة لعرض الأرقام المرجعية والمخزون المحدث ومتوسط التكلفة وحالة الإرسال المالي وبيانات المرفق.",
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <ValidationPanel
            loading={controller.loading}
            draft={controller.draft}
            supplier={controller.supplier}
            details={controller.details}
            blockingErrors={controller.blockingErrors}
            isDuplicateInvoice={controller.isDuplicateInvoice}
            financeWarning={controller.financeWarning}
            errorLabel={blockingErrorLabel}
            t={t}
          />
        </div>
      </div>
    </div>
  );
}
