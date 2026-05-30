"use client";

import * as React from "react";
import { AlertCircle, ArrowLeft, FileUp, PackageCheck, PackageSearch, ReceiptText, Save, ShieldCheck, Truck } from "lucide-react";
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
  Separator,
  Skeleton,
  Textarea,
  useLanguagePreference,
} from "@maharaja/ui";
import { useBranchDispatchDraft } from "../application/use-branch-dispatch-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import { DatePicker, SummaryItem, ValidationItem } from "../../../components/data-display";

const DEFAULT_BRANCH_REQUEST_ID = "BR-1816";

export function RecordBranchDispatchPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

  const controller = useBranchDispatchDraft(DEFAULT_BRANCH_REQUEST_ID);

  async function handleConfirm() {
    const result = await controller.confirm();
    if (result) {
      window.location.href = "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result";
    }
  }

  if (controller.loading || !controller.request) {
    return (
      <div className="p-3 sm:p-4 lg:p-6 space-y-4">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  const { request, draft, validation, batches } = controller;

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-hidden p-3 sm:space-y-5 sm:p-4 lg:p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Truck className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Record Branch Dispatch", "تسجيل صرف الفرع")}</h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Record the physical dispatch of direct-distribution goods from Main Inventory to a branch.",
                "تسجيل الصرف الفعلي لبضائع التوزيع المباشر من المخزن الرئيسي إلى الفرع.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/branch-direct-distribution-queue">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Cancel", "إلغاء")}
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={`#${request.transferVoucherReference}`}>
              <ReceiptText className="size-3.5" />
              {t("View TransferVoucher", "عرض سند التحويل")}
            </a>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <PackageCheck className="size-4 text-muted-foreground" />
            {t("Top Summary", "الملخص العلوي")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryItem label={t("Branch request ID", "رقم طلب الفرع")} value={request.branchRequestId} />
            <SummaryItem label={t("Branch name", "اسم الفرع")} value={request.branchName} />
            <SummaryItem label={t("SKU", "الصنف")} value={request.sku} />
            <SummaryItem label={t("Classification", "التصنيف")} value="DIRECT_DISTRIBUTION" tone="info" />
            <SummaryItem label={t("Source location", "موقع المصدر")} value={request.sourceLocation} />
            <SummaryItem label={t("Approved quantity in grams", "الكمية المعتمدة بالجرام")} value={formatGrams(request.approvedQuantityGrams)} />
            <SummaryItem label={t("Already dispatched quantity", "الكمية المصروفة مسبقا")} value={formatGrams(request.alreadyDispatchedGrams)} />
            <SummaryItem label={t("Remaining quantity", "الكمية المتبقية")} value={formatGrams(validation.remainingQuantity)} tone="warning" />
            <SummaryItem label={t("Status", "الحالة")} value={request.status} />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Truck className="size-4 text-muted-foreground" />
                {t("Dispatch Form", "نموذج الصرف")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  "Enter dispatched quantity, package count, courier note, timestamp, and optional evidence.",
                  "أدخل كمية الصرف وعدد العبوات وملاحظة التسليم والوقت والمرفق الاختياري.",
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")}</Label>
                  <Input type="number" min="0" step="1" value={draft.dispatchQuantity} onChange={(event) => controller.setDraft("dispatchQuantity", event.target.value)} className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Package count", "عدد العبوات")}</Label>
                  <Input type="number" min="0" step="1" value={draft.packageCount} onChange={(event) => controller.setDraft("packageCount", event.target.value)} className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch date", "تاريخ الصرف")}</Label>
                  <DatePicker value={draft.dispatchDate} onChange={(value) => controller.setDraft("dispatchDate", value)} placeholder={t("Select dispatch date", "اختر تاريخ الصرف")} dir={isRtl ? "rtl" : "ltr"} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch time", "وقت الصرف")}</Label>
                  <Input value={draft.dispatchTime} onChange={(event) => controller.setDraft("dispatchTime", event.target.value)} placeholder="HH:mm" className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs">{t("Optional attachment/evidence", "مرفق / إثبات اختياري")}</Label>
                  <div className="flex min-w-0 items-center gap-2">
                    <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => controller.setAttachment(event.target.files?.[0] ?? null)} />
                    <FileUp className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  {draft.attachment ? (
                    <p className="text-xs text-muted-foreground">
                      {draft.attachment.name} - {Math.ceil(draft.attachment.size / 1024)} KB
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("Courier / handoff note", "ملاحظة شركة الشحن / التسليم")}</Label>
                <Textarea value={draft.handoffNote} onChange={(event) => controller.setDraft("handoffNote", event.target.value)} className="min-h-24 resize-none" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageSearch className="size-4 text-muted-foreground" />
                {t("Stock and Cost Context", "سياق المخزون والتكلفة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <SummaryItem label={t("Current stock", "المخزون الحالي")} value={formatGrams(request.currentStockGrams)} />
                <div className="space-y-1.5 rounded-md border border-border/60 p-3">
                  <Label className="text-xs">{t("FEFO batch selection", "اختيار دفعة FEFO")}</Label>
                  <Select value={draft.selectedBatchId} onValueChange={(value) => controller.setDraft("selectedBatchId", value)}>
                    <SelectTrigger className="w-full bg-background" aria-label={t("FEFO batch selection", "اختيار دفعة FEFO")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {batches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.id} / {batch.expiryDate}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <SummaryItem label={t("Expiry date", "تاريخ الصلاحية")} value={controller.selectedBatch?.expiryDate ?? "-"} />
                <SummaryItem label={t("Current WAC", "متوسط التكلفة الحالي")} value={formatMoney(request.currentWac)} />
                <SummaryItem label={t("TransferVoucher reference", "مرجع سند التحويل")} value={request.transferVoucherReference} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="size-4 text-muted-foreground" />
                {t("Validation States", "حالات التحقق")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <ValidationItem
                label={t("Cannot dispatch more than approved remaining quantity", "لا يمكن صرف أكثر من الكمية المتبقية المعتمدة")}
                ok={!validation.overRemaining}
                detail={validation.overRemaining ? t("Quantity exceeds approved remaining quantity.", "الكمية تتجاوز المتبقي المعتمد.") : t("Quantity is within the approved remaining amount.", "الكمية ضمن المتبقي المعتمد.")}
              />
              <ValidationItem
                label={t("Cannot dispatch if line is not GM-approved", "لا يمكن الصرف إذا لم يكن السطر معتمدا من المدير العام")}
                ok={!validation.notGmApproved}
                detail={validation.notGmApproved ? t("Line is not GM-approved.", "السطر غير معتمد من المدير العام.") : t("Line is GM-approved.", "السطر معتمد من المدير العام.")}
              />
              <ValidationItem
                label={t("Cannot dispatch if source is not Main Inventory", "لا يمكن الصرف إذا لم يكن المصدر هو المخزن الرئيسي")}
                ok={!validation.wrongSource}
                detail={validation.wrongSource ? t("Source location is not Main Inventory.", "موقع المصدر ليس المخزن الرئيسي.") : t("Source location is Main Inventory.", "موقع المصدر هو المخزن الرئيسي.")}
              />
              <ValidationItem
                label={t("Cannot dispatch zero or negative quantity", "لا يمكن صرف كمية صفرية أو سالبة")}
                ok={!validation.zeroOrNegative}
                detail={validation.zeroOrNegative ? t("Enter a quantity greater than zero.", "أدخل كمية أكبر من صفر.") : t("Quantity is greater than zero.", "الكمية أكبر من صفر.")}
              />
              <ValidationItem
                label={t("Selected batch can cover dispatch", "الدفعة المختارة تغطي الصرف")}
                ok={!validation.overBatch}
                detail={validation.overBatch ? t("Quantity exceeds selected batch availability.", "الكمية تتجاوز المتاح في الدفعة المختارة.") : t("Batch has sufficient quantity.", "الدفعة بها كمية كافية.")}
              />

              <Separator className="my-3" />

              {validation.overRemaining ? (
                <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
                  <AlertCircle className="size-4" />
                  <AlertTitle>{t("Dispatch blocked", "تم منع الصرف")}</AlertTitle>
                  <AlertDescription>{t("Resolve validation errors before confirming dispatch.", "عالج أخطاء التحقق قبل تأكيد الصرف.")}</AlertDescription>
                </Alert>
              ) : null}

              <Button className="w-full gap-1.5" disabled={!validation.canConfirm || controller.confirming} onClick={handleConfirm}>
                <Save className="size-3.5" />
                {t("Confirm Dispatch", "تأكيد الصرف")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory/branch-direct-distribution-queue">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Cancel", "إلغاء")}
                </a>
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href={`#${request.transferVoucherReference}`}>
                  <ReceiptText className="size-3.5" />
                  {t("View TransferVoucher", "عرض سند التحويل")}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
