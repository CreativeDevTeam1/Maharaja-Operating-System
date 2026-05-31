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
        title={t("kitchenDispatch.recordKitchenDispatch")}
        description={t("kitchenDispatch.confirmThePhysicalWarehouseDispatchFrom")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory/kitchen-dispatch-queue">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("kitchenDispatch.cancel")}
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={`#${request.deliveryLedgerReference}`}>
                <BookOpen className="size-3.5" />
                {t("kitchenDispatch.viewDeliveryLedger")}
              </a>
            </Button>
          </>
        }
      />

      {validation.willBePartial ? (
        <StatusBanner
          tone="warning"
          title={t("kitchenDispatch.partialDispatchWarning")}
          description={t("kitchenDispatch.theEnteredDispatchedQuantityIsLess")}
        />
      ) : null}

      <SectionCard
        icon={ClipboardCheck}
        title={t("kitchenDispatch.requestSummary")}
        description={t("kitchenDispatch.topLevelRequestStateBeforeDispatch")}
      >
        <SummaryGrid columns={4}>
          <SummaryItem label={t("kitchenDispatch.requestId")} value={request.requestId} />
          <SummaryItem label={t("kitchenDispatch.kitchenName")} value={request.kitchenName} />
          <SummaryItem
            label={t("kitchenDispatch.requestStatus")}
            value={statusLabel(request.requestStatus, t)}
            tone={request.requestStatus === "PARTIALLY_FULFILLED" ? "warning" : "success"}
          />
          <SummaryItem label={t("kitchenDispatch.approvedQuantity")} value={formatGrams(request.approvedQuantityGrams)} />
          <SummaryItem label={t("kitchenDispatch.remainingBalance")} value={formatGrams(validation.remainingQuantity)} tone="info" />
          <SummaryItem label={t("kitchenDispatch.requester")} value={request.requester} />
          <SummaryItem label={t("kitchenDispatch.classification")} value={request.classification} />
          <SummaryItem
            label={t("kitchenDispatch.transfervoucherReference")}
            value={request.transferVoucherReference ?? t("kitchenDispatch.notGeneratedYet")}
          />
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={PackageCheck}
        title={t("kitchenDispatch.dispatchForm")}
        description={t("kitchenDispatch.recordQuantityHandoffNotesTimestampAnd")}
        contentClassName="space-y-4"
      >
        <FormGrid columns={3}>
          <FieldBlock label={t("kitchenDispatch.sku")}>
            <Select value={request.sku} disabled>
              <SelectTrigger className="w-full" aria-label={t("kitchenDispatch.sku")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={request.sku}>{request.sku}</SelectItem>
              </SelectContent>
            </Select>
          </FieldBlock>
          <FieldBlock label={t("kitchenDispatch.approvedQuantityInGrams")}>
            <Input value={request.approvedQuantityGrams} readOnly className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("kitchenDispatch.remainingQuantityInGrams")}>
            <Input value={validation.remainingQuantity} readOnly className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("kitchenDispatch.dispatchedQuantityInGrams")}>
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
          <FieldBlock label={t("kitchenDispatch.dispatchDate")}>
            <DatePicker
              value={draft.dispatchDate}
              onChange={(value) => controller.setDraft("dispatchDate", value)}
              placeholder={t("kitchenDispatch.selectDispatchDate")}
              dir={dir}
            />
          </FieldBlock>
          <FieldBlock label={t("kitchenDispatch.dispatchTime")}>
            <Input
              value={draft.dispatchTime}
              onChange={(event) => controller.setDraft("dispatchTime", event.target.value)}
              placeholder="HH:mm"
              className="font-mono"
              dir="ltr"
            />
          </FieldBlock>
        </FormGrid>

        <FieldBlock label={t("kitchenDispatch.packageHandoffNotes")}>
          <Textarea
            value={draft.handoffNotes}
            onChange={(event) => controller.setDraft("handoffNotes", event.target.value)}
            placeholder={t("kitchenDispatch.addPackageCountReceiverNameOr")}
            className="min-h-24 resize-none"
          />
        </FieldBlock>

        <FormGrid columns={2}>
          <FieldBlock label={t("kitchenDispatch.optionalAttachmentEvidence")}>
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
          <FieldBlock label={t("kitchenDispatch.idempotencyReference")}>
            <Input value={controller.idempotencyReference} readOnly className="font-mono" dir="ltr" />
            <p className="text-xs text-muted-foreground">
              {t("kitchenDispatch.handledBySystemWhenConfirmDispatch")}
            </p>
          </FieldBlock>
        </FormGrid>
      </SectionCard>

      <SectionCard
        icon={PackageSearch}
        title={t("kitchenDispatch.fefoGuidance")}
        description={t("kitchenDispatch.expiredBatchesAreExcludedBeforeDispatch")}
        contentClassName="space-y-4"
      >
        <FormGrid columns={3}>
          <FieldBlock label={t("kitchenDispatch.selectedBatch")}>
            <Select value={draft.selectedBatchId} onValueChange={(value) => controller.setDraft("selectedBatchId", value)}>
              <SelectTrigger className="w-full" aria-label={t("kitchenDispatch.selectedBatch")}>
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
          <SummaryItem label={t("kitchenDispatch.expiryDate")} value={controller.selectedBatch?.expiryDate ?? "-"} />
          <SummaryItem label={t("kitchenDispatch.availableQuantity")} value={controller.selectedBatch ? formatGrams(controller.selectedBatch.availableQuantityGrams) : "-"} />
        </FormGrid>

        <FormGrid columns={2}>
          <div className="rounded-md border border-green-500/20 bg-green-500/[0.06] p-3">
            <p className="text-sm font-medium text-green-800 dark:text-green-300">{t("kitchenDispatch.expiredBatchesExcluded")}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t(
                `${batches.filter((b) => b.expired).length} expired batch excluded from selection.`,
                `تم استبعاد ${batches.filter((b) => b.expired).length} دفعة منتهية من الاختيار.`,
              )}
            </p>
          </div>
          <div className="rounded-md border border-blue-500/20 bg-blue-500/[0.06] p-3">
            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">{t("kitchenDispatch.fifoFallbackNoteForNonPerishable")}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {request.perishable
                ? t("kitchenDispatch.perishableItemFefoIsRequired")
                : t("kitchenDispatch.nonPerishableItemUseFifoIf")}
            </p>
          </div>
        </FormGrid>
      </SectionCard>

      <ValidationPanel
        title={t("kitchenDispatch.validationStates")}
        description={t("kitchenDispatch.systemChecksBeforeDispatchConfirmation")}
        actions={
          <>
            <Button className="w-full gap-1.5" disabled={!validation.canConfirm || controller.confirming} onClick={handleConfirm}>
              {controller.confirming ? null : <Save className="size-3.5" />}
              {t("kitchenDispatch.confirmDispatch")}
            </Button>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory/kitchen-dispatch-queue">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("kitchenDispatch.cancel")}
              </a>
            </Button>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href={`#${request.deliveryLedgerReference}`}>
                <BookOpen className="size-3.5" />
                {t("kitchenDispatch.viewDeliveryLedger")}
              </a>
            </Button>
          </>
        }
      >
        <ValidationItem
          label={t("kitchenDispatch.cannotDispatchMoreThanRemainingBalance")}
          ok={!validation.overRemaining}
          detail={validation.overRemaining ? t("kitchenDispatch.dispatchedQuantityExceedsRemainingBalance") : t("kitchenDispatch.quantityIsWithinRemainingBalance")}
        />
        <ValidationItem
          label={t("kitchenDispatch.cannotDispatchInvalidRequestStates")}
          ok={!validation.invalidState}
          detail={validation.invalidState ? t("kitchenDispatch.requestStateBlocksDispatch") : t("kitchenDispatch.requestStateAllowsDispatch")}
        />
        <ValidationItem
          label={t("kitchenDispatch.cannotDispatchZeroOrNegativeQuantity")}
          ok={!validation.zeroOrNegative}
          detail={validation.zeroOrNegative ? t("kitchenDispatch.enterAQuantityGreaterThanZero") : t("kitchenDispatch.quantityIsGreaterThanZero")}
        />
        <ValidationItem
          label={t("kitchenDispatch.selectedBatchHasAvailableQuantity")}
          ok={!validation.overBatch}
          detail={validation.overBatch ? t("kitchenDispatch.dispatchedQuantityExceedsSelectedBatchAvailability") : t("kitchenDispatch.selectedBatchCanCoverTheDispatch")}
        />
      </ValidationPanel>
    </PageContainer>
  );
}
