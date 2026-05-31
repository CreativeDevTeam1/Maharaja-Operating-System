"use client";

import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Save,
  SlidersHorizontal,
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
  FieldBlock,
  FormGrid,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  SummaryGrid,
  SummaryItem,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useAdjustmentDraft } from "../application/use-adjustment-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import { ADJUSTMENT_REASON_CODES, type ReturnedReasonCode } from "../domain/types";

export function InventoryAdjustmentPage() {
  const { t } = useFactoryTranslation();
  const controller = useAdjustmentDraft();

  async function handleSubmit() {
    const result = await controller.submit();
    if (result) {
      window.location.href = "/dashboard/inventory/inventory-adjustment/approval-status";
    }
  }

  if (controller.loading || !controller.selectedSku) {
    return <PageLoading variant="form" />;
  }

  const { draft, validation, selectedSku, selectedBatch } = controller;

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        iconTone="warning"
        title={t("Inventory Adjustment", "تسوية المخزون")}
        description={t(
          "Record non-theft stock adjustments for spoilage, count variance, expiry, or other approved reasons.",
          "تسجيل تسويات المخزون غير المتعلقة بالسرقة للتلف أو انحراف الجرد أو انتهاء الصلاحية أو أسباب معتمدة أخرى.",
        )}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">{t("Cancel", "إلغاء")}</a>
            </Button>
            <Button size="sm" className="gap-1.5" disabled={validation.hasErrors || controller.submitting} onClick={handleSubmit}>
              <Save className="size-3.5" />
              {t("Submit for GM Approval", "إرسال لاعتماد المدير العام")}
            </Button>
          </>
        }
      />

      {controller.submitted && !validation.hasErrors ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("Submitted for GM Approval", "تم الإرسال لاعتماد المدير العام")}
          description={t(
            "The adjustment draft is locked for General Manager review. Idempotency and duplicate submission protection are handled by the system.",
            "تم قفل مسودة التسوية لمراجعة المدير العام. يتعامل النظام مع منع التكرار وحماية إعادة الإرسال.",
          )}
        />
      ) : null}

      {validation.theftBlocked ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("THEFT is restricted to General Manager", "THEFT مخصص للمدير العام فقط")}
          description={t(
            "Inventory Manager cannot submit theft adjustments. Use a General Manager controlled workflow.",
            "لا يمكن لمدير المخزون إرسال تسويات سرقة. استخدم سير عمل يتحكم به المدير العام.",
          )}
        />
      ) : null}

      <SectionCard icon={ClipboardList} title={t("Top Summary", "الملخص العلوي")}>
        <SummaryGrid columns={4}>
          <SummaryItem label={t("Page title", "عنوان الصفحة")} value={t("Inventory Adjustment", "تسوية المخزون")} />
          <SummaryItem label={t("Location", "الموقع")} value={t("Main Inventory", "المخزون الرئيسي")} />
          <SummaryItem label={t("Status", "الحالة")} value={t("Draft", "مسودة")} />
          <SummaryItem label={t("Approval required", "الاعتماد مطلوب من")} value={t("General Manager", "المدير العام")} />
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={SlidersHorizontal}
        title={t("Adjustment Form", "نموذج التسوية")}
        description={t("THEFT is intentionally not available for Inventory Manager.", "خيار THEFT غير متاح عمدا لمدير المخزون.")}
        contentClassName="space-y-4"
      >
        <FormGrid columns={2}>
          <FieldBlock label={t("SKU", "الصنف")}>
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
          </FieldBlock>

          <FieldBlock label={t("Batch, optional but preferred", "الدفعة، اختيارية ولكن مفضلة")}>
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
          </FieldBlock>

          <FieldBlock label={t("Quantity in grams", "الكمية بالجرام")}>
            <Input type="number" min="0" step="1" value={draft.quantityGrams} onChange={(event) => controller.setQuantity(event.target.value)} className="font-mono" dir="ltr" />
          </FieldBlock>

          <FieldBlock label={t("Reason code", "كود السبب")}>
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
          </FieldBlock>

          <FieldBlock label={t("Evidence upload", "رفع الدليل")}>
            <div className="flex items-center gap-2">
              <Input type="file" onChange={(event) => controller.setEvidence(event.target.files?.[0]?.name ?? "")} className="cursor-pointer" />
            </div>
            <p className="text-xs text-muted-foreground">{draft.evidenceName || t("Evidence is required before submission.", "الدليل مطلوب قبل الإرسال.")}</p>
          </FieldBlock>

          <FieldBlock label={t("Idempotency", "منع التكرار")}>
            <div className="flex h-9 items-center rounded-md border border-border/60 px-3 text-xs text-muted-foreground">{t("Handled by system", "يتعامل معه النظام")}</div>
          </FieldBlock>
        </FormGrid>

        <FieldBlock label={t("Notes", "ملاحظات")}>
          <Textarea
            value={draft.notes}
            onChange={(event) => controller.setNotes(event.target.value)}
            placeholder={t("Add spoilage, count, expiry, or other approved reason details.", "أضف تفاصيل التلف أو الجرد أو انتهاء الصلاحية أو السبب المعتمد الآخر.")}
            className="min-h-24 resize-none"
          />
        </FieldBlock>
      </SectionCard>

      <SectionCard icon={Calculator} title={t("Cost Impact Preview", "معاينة أثر التكلفة")}>
        <SummaryGrid columns={5}>
          <SummaryItem label={t("Current WAC", "WAC الحالي")} value={formatMoney(selectedSku.currentWac)} />
          <SummaryItem label={t("Batch-specific cost", "تكلفة الدفعة المحددة")} value={selectedBatch ? formatMoney(selectedBatch.batchCost) : t("Using WAC", "استخدام WAC")} />
          <SummaryItem label={t("Quantity adjusted", "الكمية المعدلة")} value={validation.quantityValid ? formatGrams(validation.quantity) : "-"} />
          <SummaryItem label={t("Estimated cost impact", "أثر التكلفة التقديري")} value={formatMoney(validation.estimatedCostImpact)} />
          <SummaryItem label={t("TransferVoucher preview", "معاينة سند التحويل")} value={`ADJ-TV-${selectedSku.id.toUpperCase()}-DRAFT`} />
        </SummaryGrid>
      </SectionCard>
    </PageContainer>
  );
}
