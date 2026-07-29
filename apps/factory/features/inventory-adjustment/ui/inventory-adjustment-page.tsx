"use client";

import { useRouter } from "next/navigation";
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
import { ProtectedRoute, useSession } from "@maharaja/auth";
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
import { ADJUSTMENT_REASON_CODES, GM_ADJUSTMENT_REASON_CODES, type ReturnedReasonCode } from "../domain/types";

export function InventoryAdjustmentPage() {
  const { t, isRtl } = useFactoryTranslation();
  const { can, user } = useSession();
  const router = useRouter();
  const canSubmitTheft = user?.role === "general_manager";
  const controller = useAdjustmentDraft(canSubmitTheft);
  const canSubmit = can({ allOf: ["adjustments.submit"] });
  const reasonCodes = canSubmitTheft ? GM_ADJUSTMENT_REASON_CODES : ADJUSTMENT_REASON_CODES;

  async function handleSubmit() {
    const result = await controller.submit();
    if (result) {
      router.replace("/dashboard/inventory/inventory-adjustment/approval-status");
    }
  }

  if (controller.loading) {
    return <ProtectedRoute check={{ allOf: ["adjustments.submit"] }}><PageLoading variant="form" /></ProtectedRoute>;
  }

  const { draft, validation, selectedSku, selectedBatch } = controller;

  return (
    <ProtectedRoute check={{ allOf: ["adjustments.submit"] }}>
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        iconTone="warning"
        title={t("inventoryAdjustment.inventoryAdjustment")}
        description={canSubmitTheft
          ? t("Record stock adjustments, including explained theft discrepancies.", "سجّل تسويات المخزون، بما فيها فروقات السرقة المفسّرة.")
          : t("inventoryAdjustment.recordNonTheftStockAdjustmentsFor")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">{t("inventoryAdjustment.cancel")}</a>
            </Button>
            {canSubmit ? <Button size="sm" className="gap-1.5" disabled={validation.hasErrors || controller.submitting} onClick={handleSubmit}>
              <Save className="size-3.5" />
              {t("inventoryAdjustment.submitForGmApproval")}
            </Button> : null}
          </>
        }
      />

      {controller.submitted && !validation.hasErrors ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("inventoryAdjustment.submittedForGmApproval")}
          description={t("inventoryAdjustment.theAdjustmentDraftIsLockedFor")}
        />
      ) : null}

      {controller.error ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("inventoryAdjustment.recordHasValidationErrors")}
          description={controller.error}
        />
      ) : null}

      {validation.theftBlocked ? (
        <StatusBanner
          tone="danger"
          icon={AlertCircle}
          title={t("inventoryAdjustment.theftIsRestrictedToGeneralManager")}
          description={t("inventoryAdjustment.inventoryManagerCannotSubmitTheftAdjustments")}
        />
      ) : null}

      {!selectedSku ? (
        <SectionCard
          icon={ClipboardList}
          title={t("inventoryAdjustment.noAdjustableStock")}
          description={t("inventoryAdjustment.noAdjustableStockDescription")}
        >
          <Button variant="outline" asChild>
            <a href="/dashboard/inventory">{t("inventoryAdjustment.backToInventory")}</a>
          </Button>
        </SectionCard>
      ) : (
        <>

      <SectionCard icon={ClipboardList} title={t("inventoryAdjustment.topSummary")}>
        <SummaryGrid columns={4}>
          <SummaryItem label={t("inventoryAdjustment.pageTitle")} value={t("inventoryAdjustment.inventoryAdjustment")} />
          <SummaryItem label={t("inventoryAdjustment.location")} value={t("inventoryAdjustment.mainInventory")} />
          <SummaryItem label={t("inventoryAdjustment.status")} value={t("inventoryAdjustment.draft")} />
          <SummaryItem label={t("inventoryAdjustment.approvalRequired")} value={t("inventoryAdjustment.generalManager")} />
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={SlidersHorizontal}
        title={t("inventoryAdjustment.adjustmentForm")}
        description={canSubmitTheft
          ? t("Theft adjustments require a written explanation.", "تتطلب تسويات السرقة تفسيرًا مكتوبًا.")
          : t("inventoryAdjustment.theftIsIntentionallyNotAvailableFor")}
        contentClassName="space-y-4"
      >
        <FormGrid columns={2}>
          <FieldBlock label={t("inventoryAdjustment.sku")}>
            <Select value={draft.skuId} onValueChange={controller.setSku}>
              <SelectTrigger aria-label={t("inventoryAdjustment.sku")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {controller.skus.map((sku) => (
                  <SelectItem key={sku.id} value={sku.id}>
                    {isRtl ? sku.nameAr ?? sku.name : sku.nameEn ?? sku.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldBlock>

          <FieldBlock label={t("inventoryAdjustment.batchOptionalButPreferred")}>
            <Select value={draft.batchId || "none"} onValueChange={(value) => controller.setBatch(value === "none" ? "" : value)}>
              <SelectTrigger aria-label={t("inventoryAdjustment.batch")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("inventoryAdjustment.noBatchSelected")}</SelectItem>
                {selectedSku.batches.map((batch) => (
                  <SelectItem key={batch.id} value={batch.id}>
                    {batch.id} - {formatGrams(batch.remainingGrams)} - {batch.location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldBlock>

          <FieldBlock label={t("inventoryAdjustment.quantityInGrams")}>
            <Input type="number" min="0" step="1" value={draft.quantityGrams} onChange={(event) => controller.setQuantity(event.target.value)} className="font-mono" dir="ltr" />
          </FieldBlock>

          <FieldBlock label={t("inventoryAdjustment.reasonCode")}>
            <Select value={draft.reasonCode} onValueChange={(value) => controller.setReason(value as ReturnedReasonCode)}>
              <SelectTrigger aria-label={t("inventoryAdjustment.reasonCode")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {reasonCodes.map((reason) => (
                  <SelectItem key={reason} value={reason}>
                    {reason}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldBlock>

          <FieldBlock label={t("inventoryAdjustment.idempotency")}>
            <div className="flex h-9 items-center rounded-md border border-border/60 px-3 text-xs text-muted-foreground">{t("inventoryAdjustment.handledBySystem")}</div>
          </FieldBlock>
        </FormGrid>

        <FieldBlock
          label={draft.reasonCode === "THEFT"
            ? t("Theft explanation", "تفسير واقعة السرقة")
            : t("inventoryAdjustment.notes")}
          required={draft.reasonCode === "THEFT"}
        >
          <Textarea
            value={draft.notes}
            onChange={(event) => controller.setNotes(event.target.value)}
            placeholder={t("inventoryAdjustment.addSpoilageCountExpiryOrOther")}
            className="min-h-24 resize-none"
          />
          {!validation.explanationProvided ? (
            <p className="text-xs font-medium text-destructive">
              {t("An explanation is required for theft adjustments.", "التفسير مطلوب لتسويات السرقة.")}
            </p>
          ) : null}
        </FieldBlock>
      </SectionCard>

      <SectionCard icon={Calculator} title={t("inventoryAdjustment.costImpactPreview")}>
        <SummaryGrid columns={5}>
          <SummaryItem label={t("inventoryAdjustment.currentWac")} value={formatMoney(selectedSku.currentWac, 4)} />
          <SummaryItem label={t("inventoryAdjustment.batchSpecificCost")} value={selectedBatch ? formatMoney(selectedBatch.batchCost, 4) : t("inventoryAdjustment.usingWac")} />
          <SummaryItem label={t("inventoryAdjustment.quantityAdjusted")} value={validation.quantityValid ? formatGrams(validation.quantity) : "-"} />
          <SummaryItem label={t("inventoryAdjustment.estimatedCostImpact")} value={formatMoney(validation.estimatedCostImpact)} />
          <SummaryItem label={t("inventoryAdjustment.transfervoucherPreview")} value={`ADJ-TV-${selectedSku.id.toUpperCase()}-DRAFT`} />
        </SummaryGrid>
      </SectionCard>
        </>
      )}
    </PageContainer>
    </ProtectedRoute>
  );
}
