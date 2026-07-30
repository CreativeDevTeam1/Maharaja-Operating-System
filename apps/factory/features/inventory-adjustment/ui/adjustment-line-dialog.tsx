"use client";

import * as React from "react";
import { ClipboardList, Save, SlidersHorizontal, Upload } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@maharaja/ui";
import { FieldBlock, FieldError, FormGrid } from "@/components";
import { useFactoryTranslation } from "@/lib";
import type { AdjustmentDraftController } from "../application/use-adjustment-draft";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { AdjustmentDraft, ReturnedReasonCode } from "../domain/types";
import { ADJUSTMENT_REASON_CODES } from "../domain/types";
import {
  getAdjustmentErrors,
  selectBatch,
  selectSku,
  validateAdjustment,
  type AdjustmentErrorKey,
} from "../domain/validation";

export type AdjustmentLineDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  controller: AdjustmentDraftController;
  isEditing: boolean;
  errorLabel: (key: AdjustmentErrorKey) => string;
};

/**
 * Stages an inventory adjustment without mutating the page draft until Save.
 *
 * The shared Dialog owns modality, focus trapping/restoration, responsive
 * sizing, direction, and motion. Existing adjustment validation is reused for
 * both create and edit interactions.
 */
export function AdjustmentLineDialog({
  open,
  onOpenChange,
  controller,
  isEditing,
  errorLabel,
}: AdjustmentLineDialogProps) {
  const { t, dir } = useFactoryTranslation();
  const [draft, setDraft] = React.useState<AdjustmentDraft>(() => ({ ...controller.draft }));
  const [attempted, setAttempted] = React.useState(false);

  const selectedSku = React.useMemo(
    () => selectSku(draft.skuId, controller.skus),
    [controller.skus, draft.skuId],
  );
  const selectedBatch = React.useMemo(
    () => selectBatch(draft.batchId, selectedSku),
    [draft.batchId, selectedSku],
  );
  const validation = React.useMemo(
    () => validateAdjustment(draft, selectedSku, selectedBatch),
    [draft, selectedBatch, selectedSku],
  );
  const errors = React.useMemo(() => getAdjustmentErrors(validation), [validation]);

  function patchDraft(patch: Partial<AdjustmentDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function setSku(skuId: string) {
    const nextSku = selectSku(skuId, controller.skus);
    const firstBatch =
      nextSku?.batches.find((batch) => batch.location === "Main Inventory") ?? nextSku?.batches[0];
    patchDraft({ skuId, batchId: firstBatch?.id ?? "" });
  }

  function save() {
    setAttempted(true);
    if (validation.hasErrors) return;
    controller.commitDraft(draft);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="xl"
        dir={dir}
        className="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:p-0"
      >
        <DialogHeader className="shrink-0 flex-col items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 text-start sm:px-5 sm:py-4">
          <DialogTitle className="font-heading text-base font-semibold leading-tight">
            {isEditing
              ? t("inventoryAdjustment.editAdjustment")
              : t("inventoryAdjustment.addNewAdjustment")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t("inventoryAdjustment.captureAdjustmentThenReview")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5" tabIndex={0}>
          <section aria-labelledby="adjustment-record-section" className="space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardList aria-hidden="true" className="size-4 text-muted-foreground" />
              <h3 id="adjustment-record-section" className="text-sm font-semibold text-foreground">
                {t("inventoryAdjustment.recordInformation")}
              </h3>
            </div>

            <FormGrid columns={2}>
              <FieldBlock label={t("inventoryAdjustment.location")}>
                <div className="flex h-9 items-center rounded-md border border-border/60 px-3 text-sm text-foreground">
                  {t("inventoryAdjustment.mainInventory")}
                </div>
              </FieldBlock>
              <FieldBlock label={t("inventoryAdjustment.idempotency")}>
                <div className="flex h-9 items-center rounded-md border border-border/60 px-3 text-sm text-muted-foreground">
                  {t("inventoryAdjustment.handledBySystem")}
                </div>
              </FieldBlock>
            </FormGrid>
          </section>

          <section aria-labelledby="adjustment-lines-section" className="space-y-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal aria-hidden="true" className="size-4 text-muted-foreground" />
              <h3 id="adjustment-lines-section" className="text-sm font-semibold text-foreground">
                {t("inventoryAdjustment.adjustmentDetails")}
              </h3>
            </div>

            <div
              data-slot="adjustment-line-editor"
              className="rounded-lg border border-border bg-card p-3 sm:p-4"
            >
              <FormGrid columns={2}>
                <FieldBlock label={t("inventoryAdjustment.sku")} required>
                  <Select value={draft.skuId} onValueChange={setSku}>
                    <SelectTrigger aria-label={t("inventoryAdjustment.sku")}>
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

                <FieldBlock label={t("inventoryAdjustment.batchOptionalButPreferred")}>
                  <Select
                    value={draft.batchId || "none"}
                    onValueChange={(value) => patchDraft({ batchId: value === "none" ? "" : value })}
                  >
                    <SelectTrigger aria-label={t("inventoryAdjustment.batch")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("inventoryAdjustment.noBatchSelected")}</SelectItem>
                      {selectedSku?.batches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.id} - {formatGrams(batch.remainingGrams)} - {batch.location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldBlock>

                <FieldBlock label={t("inventoryAdjustment.quantityInGrams")} required>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={draft.quantityGrams}
                    onChange={(event) => patchDraft({ quantityGrams: event.target.value })}
                    aria-label={t("inventoryAdjustment.quantityInGrams")}
                    aria-invalid={attempted && (!validation.quantityValid || !validation.quantityWithinRemaining)}
                    className="font-mono"
                    dir="ltr"
                  />
                </FieldBlock>

                <FieldBlock label={t("inventoryAdjustment.reasonCode")} required>
                  <Select
                    value={draft.reasonCode}
                    onValueChange={(value) => patchDraft({ reasonCode: value as ReturnedReasonCode })}
                  >
                    <SelectTrigger
                      aria-label={t("inventoryAdjustment.reasonCode")}
                      aria-invalid={attempted && !validation.reasonAllowed}
                    >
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

                <FieldBlock label={t("inventoryAdjustment.evidenceUpload")} required>
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      aria-label={t("inventoryAdjustment.evidenceUpload")}
                      aria-invalid={attempted && !validation.evidenceAttached}
                      onChange={(event) =>
                        patchDraft({ evidenceName: event.target.files?.[0]?.name ?? "" })
                      }
                      className="cursor-pointer"
                    />
                    <Upload aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  <p
                    className={
                      draft.evidenceName
                        ? "text-xs text-muted-foreground"
                        : "text-xs font-medium text-destructive"
                    }
                  >
                    {draft.evidenceName || t("inventoryAdjustment.evidenceIsRequiredBeforeSubmission")}
                  </p>
                </FieldBlock>
              </FormGrid>

              <div className="mt-4">
                <FieldBlock label={t("inventoryAdjustment.notes")}>
                  <Textarea
                    value={draft.notes}
                    onChange={(event) => patchDraft({ notes: event.target.value })}
                    placeholder={t("inventoryAdjustment.addSpoilageCountExpiryOrOther")}
                    aria-label={t("inventoryAdjustment.notes")}
                    className="min-h-20 w-full resize-none"
                  />
                </FieldBlock>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <p className="text-xs text-muted-foreground">
                  {t("inventoryAdjustment.stockAvailability")}:{" "}
                  <span className="font-mono tabular-nums text-foreground">
                    {formatGrams(validation.remainingQuantity)}
                  </span>
                  {" · "}
                  {t("inventoryAdjustment.currentWac")}:{" "}
                  <span className="font-mono tabular-nums text-foreground">
                    {formatMoney(validation.unitCost, 4)}
                  </span>
                  {" · "}
                  {t("inventoryAdjustment.estimatedCostImpact")}:{" "}
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatMoney(validation.estimatedCostImpact)}
                  </span>
                </p>
                {attempted && errors.length > 0 ? (
                  <FieldError message={errors.map(errorLabel).join(" · ")} />
                ) : null}
              </div>
            </div>
          </section>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("inventoryAdjustment.cancel")}
          </Button>
          <Button type="button" className="gap-1.5" onClick={save}>
            <Save aria-hidden="true" className="size-3.5" />
            {t("inventoryAdjustment.save")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
