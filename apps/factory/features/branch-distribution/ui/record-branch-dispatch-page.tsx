"use client";

import { ArrowLeft, FileUp, PackageCheck, PackageSearch, ReceiptText, Save, Truck } from "lucide-react";
import {
  Button,
  Input,
  Label,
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
import { useBranchDispatchDraft } from "../application/use-branch-dispatch-draft";
import { formatGrams, formatMoney } from "../domain/formatting";

const DEFAULT_BRANCH_REQUEST_ID = "BR-1816";

export function RecordBranchDispatchPage() {
  const { t, dir } = useFactoryTranslation();
  const controller = useBranchDispatchDraft(DEFAULT_BRANCH_REQUEST_ID);

  async function handleConfirm() {
    const result = await controller.confirm();
    if (result) {
      window.location.href = "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result";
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
        title={t("Record Branch Dispatch", "تسجيل صرف الفرع")}
        description={t(
          "Record the physical dispatch of direct-distribution goods from Main Inventory to a branch.",
          "تسجيل الصرف الفعلي لبضائع التوزيع المباشر من المخزن الرئيسي إلى الفرع.",
        )}
        actions={
          <>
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
          </>
        }
      />

      <SectionCard icon={PackageCheck} title={t("Top Summary", "الملخص العلوي")}>
        <SummaryGrid columns={4}>
          <SummaryItem label={t("Branch request ID", "رقم طلب الفرع")} value={request.branchRequestId} />
          <SummaryItem label={t("Branch name", "اسم الفرع")} value={request.branchName} />
          <SummaryItem label={t("SKU", "الصنف")} value={request.sku} />
          <SummaryItem label={t("Classification", "التصنيف")} value="DIRECT_DISTRIBUTION" tone="info" />
          <SummaryItem label={t("Source location", "موقع المصدر")} value={request.sourceLocation} />
          <SummaryItem label={t("Approved quantity in grams", "الكمية المعتمدة بالجرام")} value={formatGrams(request.approvedQuantityGrams)} />
          <SummaryItem label={t("Already dispatched quantity", "الكمية المصروفة مسبقا")} value={formatGrams(request.alreadyDispatchedGrams)} />
          <SummaryItem label={t("Remaining quantity", "الكمية المتبقية")} value={formatGrams(validation.remainingQuantity)} tone="warning" />
          <SummaryItem label={t("Status", "الحالة")} value={request.status} />
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={Truck}
        title={t("Dispatch Form", "نموذج الصرف")}
        description={t(
          "Enter dispatched quantity, package count, courier note, timestamp, and optional evidence.",
          "أدخل كمية الصرف وعدد العبوات وملاحظة التسليم والوقت والمرفق الاختياري.",
        )}
        contentClassName="space-y-4"
      >
        <FormGrid columns={3}>
          <FieldBlock label={t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")}>
            <Input type="number" min="0" step="1" value={draft.dispatchQuantity} onChange={(event) => controller.setDraft("dispatchQuantity", event.target.value)} className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("Package count", "عدد العبوات")}>
            <Input type="number" min="0" step="1" value={draft.packageCount} onChange={(event) => controller.setDraft("packageCount", event.target.value)} className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("Dispatch date", "تاريخ الصرف")}>
            <DatePicker value={draft.dispatchDate} onChange={(value) => controller.setDraft("dispatchDate", value)} placeholder={t("Select dispatch date", "اختر تاريخ الصرف")} dir={dir} />
          </FieldBlock>
          <FieldBlock label={t("Dispatch time", "وقت الصرف")}>
            <Input value={draft.dispatchTime} onChange={(event) => controller.setDraft("dispatchTime", event.target.value)} placeholder="HH:mm" className="font-mono" dir="ltr" />
          </FieldBlock>
          <div className="md:col-span-2 space-y-1.5">
            <Label className="text-xs font-medium">{t("Optional attachment/evidence", "مرفق / إثبات اختياري")}</Label>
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
        </FormGrid>
        <FieldBlock label={t("Courier / handoff note", "ملاحظة شركة الشحن / التسليم")}>
          <Textarea value={draft.handoffNote} onChange={(event) => controller.setDraft("handoffNote", event.target.value)} className="min-h-24 resize-none" />
        </FieldBlock>
      </SectionCard>

      <SectionCard icon={PackageSearch} title={t("Stock and Cost Context", "سياق المخزون والتكلفة")}>
        <SummaryGrid columns={3}>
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
        </SummaryGrid>
      </SectionCard>

      <ValidationPanel
        title={t("Validation States", "حالات التحقق")}
        banner={
          validation.overRemaining ? (
            <StatusBanner
              tone="danger"
              title={t("Dispatch blocked", "تم منع الصرف")}
              description={t("Resolve validation errors before confirming dispatch.", "عالج أخطاء التحقق قبل تأكيد الصرف.")}
            />
          ) : null
        }
        actions={
          <>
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
          </>
        }
      >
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
      </ValidationPanel>
    </PageContainer>
  );
}
