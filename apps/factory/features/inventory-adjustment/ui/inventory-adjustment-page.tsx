"use client";

import * as React from "react";
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Textarea,
  useLanguagePreference,
} from "@maharaja/ui";
import { useAdjustmentDraft } from "../application/use-adjustment-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import { ADJUSTMENT_REASON_CODES, type ReturnedReasonCode } from "../domain/types";
import { SummaryItem } from "../../../components/data-display";

export function InventoryAdjustmentPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

  const controller = useAdjustmentDraft();

  async function handleSubmit() {
    const result = await controller.submit();
    if (result) {
      window.location.href = "/dashboard/inventory/inventory-adjustment/approval-status";
    }
  }

  if (controller.loading || !controller.selectedSku) {
    return (
      <div className="p-3 sm:p-4 lg:p-6 space-y-4">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  const { draft, validation, selectedSku, selectedBatch } = controller;

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-yellow-500/10 ring-1 ring-yellow-500/20">
            <SlidersHorizontal className="size-5 text-yellow-700 dark:text-yellow-400" />
          </div>
          <div>
            <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Inventory Adjustment", "تسوية المخزون")}</h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Record non-theft stock adjustments for spoilage, count variance, expiry, or other approved reasons.",
                "تسجيل تسويات المخزون غير المتعلقة بالسرقة للتلف أو انحراف الجرد أو انتهاء الصلاحية أو أسباب معتمدة أخرى.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">{t("Cancel", "إلغاء")}</a>
          </Button>
          <Button size="sm" className="gap-1.5" disabled={validation.hasErrors || controller.submitting} onClick={handleSubmit}>
            <Save className="size-3.5" />
            {t("Submit for GM Approval", "إرسال لاعتماد المدير العام")}
          </Button>
        </div>
      </div>

      {controller.submitted && !validation.hasErrors ? (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Submitted for GM Approval", "تم الإرسال لاعتماد المدير العام")}</AlertTitle>
          <AlertDescription>
            {t(
              "The adjustment draft is locked for General Manager review. Idempotency and duplicate submission protection are handled by the system.",
              "تم قفل مسودة التسوية لمراجعة المدير العام. يتعامل النظام مع منع التكرار وحماية إعادة الإرسال.",
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      {validation.theftBlocked ? (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("THEFT is restricted to General Manager", "THEFT مخصص للمدير العام فقط")}</AlertTitle>
          <AlertDescription>
            {t(
              "Inventory Manager cannot submit theft adjustments. Use a General Manager controlled workflow.",
              "لا يمكن لمدير المخزون إرسال تسويات سرقة. استخدم سير عمل يتحكم به المدير العام.",
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <ClipboardList className="size-4 text-muted-foreground" />
            {t("Top Summary", "الملخص العلوي")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryItem label={t("Page title", "عنوان الصفحة")} value={t("Inventory Adjustment", "تسوية المخزون")} />
            <SummaryItem label={t("Location", "الموقع")} value={t("Main Inventory", "المخزون الرئيسي")} />
            <SummaryItem label={t("Status", "الحالة")} value={t("Draft", "مسودة")} />
            <SummaryItem label={t("Approval required", "الاعتماد مطلوب من")} value={t("General Manager", "المدير العام")} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <SlidersHorizontal className="size-4 text-muted-foreground" />
                {t("Adjustment Form", "نموذج التسوية")}
              </CardTitle>
              <CardDescription className="text-xs">{t("THEFT is intentionally not available for Inventory Manager.", "خيار THEFT غير متاح عمدا لمدير المخزون.")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("SKU", "الصنف")}</Label>
                  <Select value={draft.skuId} onValueChange={controller.setSku}>
                    <SelectTrigger className="w-full" aria-label={t("SKU", "الصنف")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {controller.skus.map((sku) => (
                        <SelectItem key={sku.id} value={sku.id}>
                          {sku.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Batch, optional but preferred", "الدفعة، اختيارية ولكن مفضلة")}</Label>
                  <Select value={draft.batchId || "none"} onValueChange={(value) => controller.setBatch(value === "none" ? "" : value)}>
                    <SelectTrigger className="w-full" aria-label={t("Batch", "الدفعة")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("No batch selected", "بدون دفعة محددة")}</SelectItem>
                      {selectedSku.batches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.id} - {formatGrams(batch.remainingGrams)} - {batch.location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Quantity in grams", "الكمية بالجرام")}</Label>
                  <Input type="number" min="0" step="1" value={draft.quantityGrams} onChange={(event) => controller.setQuantity(event.target.value)} className="font-mono" dir="ltr" />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Reason code", "كود السبب")}</Label>
                  <Select value={draft.reasonCode} onValueChange={(value) => controller.setReason(value as ReturnedReasonCode)}>
                    <SelectTrigger className="w-full" aria-label={t("Reason code", "كود السبب")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ADJUSTMENT_REASON_CODES.map((reason) => (
                        <SelectItem key={reason} value={reason}>
                          {reason}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Evidence upload", "رفع الدليل")}</Label>
                  <div className="flex items-center gap-2">
                    <Input type="file" onChange={(event) => controller.setEvidence(event.target.files?.[0]?.name ?? "")} className="cursor-pointer" />
                  </div>
                  <p className="text-xs text-muted-foreground">{draft.evidenceName || t("Evidence is required before submission.", "الدليل مطلوب قبل الإرسال.")}</p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Idempotency", "منع التكرار")}</Label>
                  <div className="flex h-9 items-center rounded-md border border-border/60 px-3 text-xs text-muted-foreground">{t("Handled by system", "يتعامل معه النظام")}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{t("Notes", "ملاحظات")}</Label>
                <Textarea value={draft.notes} onChange={(event) => controller.setNotes(event.target.value)} placeholder={t("Add spoilage, count, expiry, or other approved reason details.", "أضف تفاصيل التلف أو الجرد أو انتهاء الصلاحية أو السبب المعتمد الآخر.")} className="min-h-24 resize-none" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Calculator className="size-4 text-muted-foreground" />
                {t("Cost Impact Preview", "معاينة أثر التكلفة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <SummaryItem label={t("Current WAC", "WAC الحالي")} value={formatMoney(selectedSku.currentWac)} />
                <SummaryItem label={t("Batch-specific cost", "تكلفة الدفعة المحددة")} value={selectedBatch ? formatMoney(selectedBatch.batchCost) : t("Using WAC", "استخدام WAC")} />
                <SummaryItem label={t("Quantity adjusted", "الكمية المعدلة")} value={validation.quantityValid ? formatGrams(validation.quantity) : "-"} />
                <SummaryItem label={t("Estimated cost impact", "أثر التكلفة التقديري")} value={formatMoney(validation.estimatedCostImpact)} />
                <SummaryItem label={t("TransferVoucher preview", "معاينة سند التحويل")} value={`ADJ-TV-${selectedSku.id.toUpperCase()}-DRAFT`} />
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
