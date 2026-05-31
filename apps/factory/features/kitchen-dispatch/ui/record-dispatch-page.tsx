"use client";

import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileUp,
  PackageCheck,
  PackageSearch,
  Save,
  Truck,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@maharaja/ui";
import {
  DatePicker,
  FieldBlock,
  FormGrid,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  SummaryGrid,
  SummaryItem,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useDispatchDraft } from "../application/use-dispatch-draft";
import { formatGrams } from "../domain/formatting";
import { statusLabel } from "./labels";

const DEFAULT_REQUEST_ID = "KR-2031";

export function RecordDispatchPage() {
  const { t, isRtl, dir } = useFactoryTranslation();
  const controller = useDispatchDraft(DEFAULT_REQUEST_ID);

  async function handleConfirm() {
    const result = await controller.confirm();
    if (result) {
      window.location.href = "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result";
    }
  }

  if (controller.loading || !controller.request) {
    return <PageLoading variant="form" />;
  }

  const { request, draft, validation, batches } = controller;

  return (
    <PageContainer>
      <PageHeader
        icon={Truck}
        iconTone="info"
        title={t("Record Kitchen Dispatch", "تسجيل صرف للمطبخ")}
        description={t("Confirm the physical warehouse dispatch from Main Inventory.", "تأكيد الصرف الفعلي من المخزن الرئيسي.")}
        actions={
          <>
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
          </>
        }
      />

      {validation.willBePartial ? (
        <StatusBanner
          tone="warning"
          title={t("Partial dispatch warning", "تحذير صرف جزئي")}
          description={t("The entered dispatched quantity is less than the remaining balance.", "كمية الصرف المدخلة أقل من الرصيد المتبقي.")}
        />
      ) : null}

      <SectionCard
        icon={ClipboardCheck}
        title={t("Request Summary", "ملخص الطلب")}
        description={t("Top-level request state before dispatch confirmation.", "حالة الطلب الأساسية قبل تأكيد الصرف.")}
      >
        <SummaryGrid columns={4}>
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
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={PackageCheck}
        title={t("Dispatch Form", "نموذج الصرف")}
        description={t("Record quantity, handoff notes, timestamp, and optional evidence.", "سجل الكمية وملاحظات التسليم والوقت والمرفق الاختياري.")}
        contentClassName="space-y-4"
      >
        <FormGrid columns={3}>
          <FieldBlock label={t("SKU", "الصنف")}>
            <Select value={request.sku} disabled>
              <SelectTrigger className="w-full" aria-label={t("SKU", "الصنف")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={request.sku}>{request.sku}</SelectItem>
              </SelectContent>
            </Select>
          </FieldBlock>
          <FieldBlock label={t("Approved quantity in grams", "الكمية المعتمدة بالجرام")}>
            <Input value={request.approvedQuantityGrams} readOnly className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("Remaining quantity in grams", "الكمية المتبقية بالجرام")}>
            <Input value={validation.remainingQuantity} readOnly className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")}>
            <Input
              type="number"
              min="0"
              step="1"
              value={draft.dispatchedQuantity}
              onChange={(event) => controller.setDraft("dispatchedQuantity", event.target.value)}
              className="font-mono"
              dir="ltr"
            />
          </FieldBlock>
          <FieldBlock label={t("Dispatch date", "تاريخ الصرف")}>
            <DatePicker
              value={draft.dispatchDate}
              onChange={(value) => controller.setDraft("dispatchDate", value)}
              placeholder={t("Select dispatch date", "اختر تاريخ الصرف")}
              dir={dir}
            />
          </FieldBlock>
          <FieldBlock label={t("Dispatch time", "وقت الصرف")}>
            <Input
              value={draft.dispatchTime}
              onChange={(event) => controller.setDraft("dispatchTime", event.target.value)}
              placeholder="HH:mm"
              className="font-mono"
              dir="ltr"
            />
          </FieldBlock>
        </FormGrid>

        <FieldBlock label={t("Package / handoff notes", "ملاحظات التغليف / التسليم")}>
          <Textarea
            value={draft.handoffNotes}
            onChange={(event) => controller.setDraft("handoffNotes", event.target.value)}
            placeholder={t("Add package count, receiver name, or handoff condition", "أضف عدد العبوات أو اسم المستلم أو حالة التسليم")}
            className="min-h-24 resize-none"
          />
        </FieldBlock>

        <FormGrid columns={2}>
          <FieldBlock label={t("Optional attachment/evidence", "مرفق / إثبات اختياري")}>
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
          </FieldBlock>
          <FieldBlock label={t("Idempotency reference", "مرجع منع التكرار")}>
            <Input value={controller.idempotencyReference} readOnly className="font-mono" dir="ltr" />
            <p className="text-xs text-muted-foreground">
              {t("Handled by system when Confirm Dispatch is submitted.", "يتولى النظام التعامل معه عند تأكيد الصرف.")}
            </p>
          </FieldBlock>
        </FormGrid>
      </SectionCard>

      <SectionCard
        icon={PackageSearch}
        title={t("FEFO Guidance", "إرشادات FEFO")}
        description={t(
          "Expired batches are excluded before dispatch. Non-perishable items may use FIFO fallback.",
          "يتم استبعاد الدفعات المنتهية قبل الصرف. يمكن استخدام FIFO للأصناف غير القابلة للتلف.",
        )}
        contentClassName="space-y-4"
      >
        <FormGrid columns={3}>
          <FieldBlock label={t("Selected batch", "الدفعة المختارة")}>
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
          </FieldBlock>
          <SummaryItem label={t("Expiry date", "تاريخ الصلاحية")} value={controller.selectedBatch?.expiryDate ?? "-"} />
          <SummaryItem label={t("Available quantity", "الكمية المتاحة")} value={controller.selectedBatch ? formatGrams(controller.selectedBatch.availableQuantityGrams) : "-"} />
        </FormGrid>

        <FormGrid columns={2}>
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
        </FormGrid>
      </SectionCard>

      <ValidationPanel
        title={t("Validation States", "حالات التحقق")}
        description={t("System checks before dispatch confirmation.", "فحوصات النظام قبل تأكيد الصرف.")}
        actions={
          <>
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
          </>
        }
      >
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
      </ValidationPanel>
    </PageContainer>
  );
}
