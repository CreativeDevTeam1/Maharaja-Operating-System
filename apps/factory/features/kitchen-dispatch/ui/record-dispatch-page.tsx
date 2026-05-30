"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileUp,
  PackageCheck,
  PackageSearch,
  Save,
  ShieldCheck,
  Truck,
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
  Separator,
  Skeleton,
  Textarea,
  useLanguagePreference,
} from "@maharaja/ui";
import { useDispatchDraft } from "../application/use-dispatch-draft";
import { formatGrams } from "../domain/formatting";
import { DatePicker, SummaryItem, ValidationItem } from "../../../components/data-display";
import { statusLabel } from "./labels";

const DEFAULT_REQUEST_ID = "KR-2031";

export function RecordDispatchPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

  const controller = useDispatchDraft(DEFAULT_REQUEST_ID);

  async function handleConfirm() {
    const result = await controller.confirm();
    if (result) {
      window.location.href = "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result";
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
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Truck className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Record Kitchen Dispatch", "تسجيل صرف للمطبخ")}</h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Confirm the physical warehouse dispatch from Main Inventory.", "تأكيد الصرف الفعلي من المخزن الرئيسي.")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/kitchen-dispatch-queue">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Cancel", "إلغاء")}
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={`#${request.deliveryLedgerReference}`}>
              <BookOpen className="size-3.5" />
              {t("View Delivery Ledger", "عرض دفتر التسليم")}
            </a>
          </Button>
        </div>
      </div>

      {validation.willBePartial ? (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Partial dispatch warning", "تحذير صرف جزئي")}</AlertTitle>
          <AlertDescription>{t("The entered dispatched quantity is less than the remaining balance.", "كمية الصرف المدخلة أقل من الرصيد المتبقي.")}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" />
            {t("Request Summary", "ملخص الطلب")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Top-level request state before dispatch confirmation.", "حالة الطلب الأساسية قبل تأكيد الصرف.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryItem label={t("Request ID", "رقم الطلب")} value={request.requestId} />
            <SummaryItem label={t("Kitchen name", "اسم المطبخ")} value={request.kitchenName} />
            <SummaryItem
              label={t("Request status", "حالة الطلب")}
              value={statusLabel(request.requestStatus, t)}
              tone={request.requestStatus === "PARTIALLY_FULFILLED" ? "warning" : "success"}
            />
            <SummaryItem label={t("Approved quantity", "الكمية المعتمدة")} value={formatGrams(request.approvedQuantityGrams)} />
            <SummaryItem label={t("Remaining balance", "الرصيد المتبقي")} value={formatGrams(validation.remainingQuantity)} tone="info" />
            <SummaryItem label={t("Requester", "مقدم الطلب")} value={request.requester} />
            <SummaryItem label={t("Classification", "التصنيف")} value={request.classification} />
            <SummaryItem
              label={t("TransferVoucher reference", "مرجع سند التحويل")}
              value={request.transferVoucherReference ?? t("Not generated yet", "لم يتم إنشاؤه بعد")}
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageCheck className="size-4 text-muted-foreground" />
                {t("Dispatch Form", "نموذج الصرف")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Record quantity, handoff notes, timestamp, and optional evidence.", "سجل الكمية وملاحظات التسليم والوقت والمرفق الاختياري.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("SKU", "الصنف")}</Label>
                  <Select value={request.sku} disabled>
                    <SelectTrigger className="w-full" aria-label={t("SKU", "الصنف")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={request.sku}>{request.sku}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Approved quantity in grams", "الكمية المعتمدة بالجرام")}</Label>
                  <Input value={request.approvedQuantityGrams} readOnly className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Remaining quantity in grams", "الكمية المتبقية بالجرام")}</Label>
                  <Input value={validation.remainingQuantity} readOnly className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")}</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={draft.dispatchedQuantity}
                    onChange={(event) => controller.setDraft("dispatchedQuantity", event.target.value)}
                    className="font-mono"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch date", "تاريخ الصرف")}</Label>
                  <DatePicker
                    value={draft.dispatchDate}
                    onChange={(value) => controller.setDraft("dispatchDate", value)}
                    placeholder={t("Select dispatch date", "اختر تاريخ الصرف")}
                    dir={isRtl ? "rtl" : "ltr"}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch time", "وقت الصرف")}</Label>
                  <Input
                    value={draft.dispatchTime}
                    onChange={(event) => controller.setDraft("dispatchTime", event.target.value)}
                    placeholder="HH:mm"
                    className="font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{t("Package / handoff notes", "ملاحظات التغليف / التسليم")}</Label>
                <Textarea
                  value={draft.handoffNotes}
                  onChange={(event) => controller.setDraft("handoffNotes", event.target.value)}
                  placeholder={t("Add package count, receiver name, or handoff condition", "أضف عدد العبوات أو اسم المستلم أو حالة التسليم")}
                  className="min-h-24 resize-none"
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Optional attachment/evidence", "مرفق / إثبات اختياري")}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(event) => controller.setAttachment(event.target.files?.[0] ?? null)}
                    />
                    <FileUp className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  {draft.attachment ? (
                    <p className="text-xs text-muted-foreground">
                      {draft.attachment.name} - {Math.ceil(draft.attachment.size / 1024)} KB
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Idempotency reference", "مرجع منع التكرار")}</Label>
                  <Input value={controller.idempotencyReference} readOnly className="font-mono" dir="ltr" />
                  <p className="text-xs text-muted-foreground">
                    {t("Handled by system when Confirm Dispatch is submitted.", "يتولى النظام التعامل معه عند تأكيد الصرف.")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageSearch className="size-4 text-muted-foreground" />
                {t("FEFO Guidance", "إرشادات FEFO")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  "Expired batches are excluded before dispatch. Non-perishable items may use FIFO fallback.",
                  "يتم استبعاد الدفعات المنتهية قبل الصرف. يمكن استخدام FIFO للأصناف غير القابلة للتلف.",
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Selected batch", "الدفعة المختارة")}</Label>
                  <Select value={draft.selectedBatchId} onValueChange={(value) => controller.setDraft("selectedBatchId", value)}>
                    <SelectTrigger className="w-full" aria-label={t("Selected batch", "الدفعة المختارة")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {controller.availableBatches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.id} / {batch.expiryDate}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <SummaryItem label={t("Expiry date", "تاريخ الصلاحية")} value={controller.selectedBatch?.expiryDate ?? "-"} />
                <SummaryItem label={t("Available quantity", "الكمية المتاحة")} value={controller.selectedBatch ? formatGrams(controller.selectedBatch.availableQuantityGrams) : "-"} />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-md border border-green-500/20 bg-green-500/[0.06] p-3">
                  <p className="text-sm font-medium text-green-800 dark:text-green-300">{t("Expired batches excluded", "تم استبعاد الدفعات المنتهية")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t(
                      `${batches.filter((b) => b.expired).length} expired batch excluded from selection.`,
                      `تم استبعاد ${batches.filter((b) => b.expired).length} دفعة منتهية من الاختيار.`,
                    )}
                  </p>
                </div>
                <div className="rounded-md border border-blue-500/20 bg-blue-500/[0.06] p-3">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-300">{t("FIFO fallback note for non-perishable items", "ملاحظة FIFO للأصناف غير القابلة للتلف")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {request.perishable
                      ? t("Perishable item: FEFO is required.", "صنف قابل للتلف: يجب استخدام FEFO.")
                      : t("Non-perishable item: use FIFO if expiry is not operationally relevant.", "صنف غير قابل للتلف: استخدم FIFO إذا لم تكن الصلاحية مؤثرة تشغيليا.")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="size-4 text-muted-foreground" />
                {t("Validation States", "حالات التحقق")}
              </CardTitle>
              <CardDescription className="text-xs">{t("System checks before dispatch confirmation.", "فحوصات النظام قبل تأكيد الصرف.")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <ValidationItem
                label={t("Cannot dispatch more than remaining balance", "لا يمكن صرف أكثر من الرصيد المتبقي")}
                ok={!validation.overRemaining}
                detail={validation.overRemaining ? t("Dispatched quantity exceeds remaining balance.", "كمية الصرف تتجاوز الرصيد المتبقي.") : t("Quantity is within remaining balance.", "الكمية ضمن الرصيد المتبقي.")}
              />
              <ValidationItem
                label={t("Cannot dispatch invalid request states", "لا يمكن صرف حالات طلب غير صالحة")}
                ok={!validation.invalidState}
                detail={validation.invalidState ? t("Request state blocks dispatch.", "حالة الطلب تمنع الصرف.") : t("Request state allows dispatch.", "حالة الطلب تسمح بالصرف.")}
              />
              <ValidationItem
                label={t("Cannot dispatch zero or negative quantity", "لا يمكن صرف كمية صفرية أو سالبة")}
                ok={!validation.zeroOrNegative}
                detail={validation.zeroOrNegative ? t("Enter a quantity greater than zero.", "أدخل كمية أكبر من صفر.") : t("Quantity is greater than zero.", "الكمية أكبر من صفر.")}
              />
              <ValidationItem
                label={t("Selected batch has available quantity", "الدفعة المختارة بها كمية متاحة")}
                ok={!validation.overBatch}
                detail={validation.overBatch ? t("Dispatched quantity exceeds selected batch availability.", "كمية الصرف تتجاوز المتاح في الدفعة المختارة.") : t("Selected batch can cover the dispatch.", "الدفعة المختارة تغطي الصرف.")}
              />

              <Separator className="my-3" />

              <Button className="w-full gap-1.5" disabled={!validation.canConfirm || controller.confirming} onClick={handleConfirm}>
                {controller.confirming ? null : <Save className="size-3.5" />}
                {t("Confirm Dispatch", "تأكيد الصرف")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory/kitchen-dispatch-queue">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Cancel", "إلغاء")}
                </a>
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href={`#${request.deliveryLedgerReference}`}>
                  <BookOpen className="size-3.5" />
                  {t("View Delivery Ledger", "عرض دفتر التسليم")}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
