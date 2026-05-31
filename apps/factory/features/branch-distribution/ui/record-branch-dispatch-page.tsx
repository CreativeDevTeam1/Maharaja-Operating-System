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
        title={t("branchDistribution.recordBranchDispatch_2")}
        description={t("branchDistribution.recordThePhysicalDispatchOfDirect")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory/branch-direct-distribution-queue">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("branchDistribution.cancel")}
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={`#${request.transferVoucherReference}`}>
                <ReceiptText className="size-3.5" />
                {t("branchDistribution.viewTransfervoucher")}
              </a>
            </Button>
          </>
        }
      />

      <SectionCard icon={PackageCheck} title={t("branchDistribution.topSummary")}>
        <SummaryGrid columns={4}>
          <SummaryItem label={t("branchDistribution.branchRequestId")} value={request.branchRequestId} />
          <SummaryItem label={t("branchDistribution.branchName")} value={request.branchName} />
          <SummaryItem label={t("branchDistribution.sku")} value={request.sku} />
          <SummaryItem label={t("branchDistribution.classification")} value="DIRECT_DISTRIBUTION" tone="info" />
          <SummaryItem label={t("branchDistribution.sourceLocation")} value={request.sourceLocation} />
          <SummaryItem label={t("branchDistribution.approvedQuantityInGrams")} value={formatGrams(request.approvedQuantityGrams)} />
          <SummaryItem label={t("branchDistribution.alreadyDispatchedQuantity")} value={formatGrams(request.alreadyDispatchedGrams)} />
          <SummaryItem label={t("branchDistribution.remainingQuantity")} value={formatGrams(validation.remainingQuantity)} tone="warning" />
          <SummaryItem label={t("branchDistribution.status")} value={request.status} />
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={Truck}
        title={t("branchDistribution.dispatchForm")}
        description={t("branchDistribution.enterDispatchedQuantityPackageCountCourier")}
        contentClassName="space-y-4"
      >
        <FormGrid columns={3}>
          <FieldBlock label={t("branchDistribution.dispatchedQuantityInGrams")}>
            <Input type="number" min="0" step="1" value={draft.dispatchQuantity} onChange={(event) => controller.setDraft("dispatchQuantity", event.target.value)} className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("branchDistribution.packageCount")}>
            <Input type="number" min="0" step="1" value={draft.packageCount} onChange={(event) => controller.setDraft("packageCount", event.target.value)} className="font-mono" dir="ltr" />
          </FieldBlock>
          <FieldBlock label={t("branchDistribution.dispatchDate")}>
            <DatePicker value={draft.dispatchDate} onChange={(value) => controller.setDraft("dispatchDate", value)} placeholder={t("branchDistribution.selectDispatchDate")} dir={dir} />
          </FieldBlock>
          <FieldBlock label={t("branchDistribution.dispatchTime")}>
            <Input value={draft.dispatchTime} onChange={(event) => controller.setDraft("dispatchTime", event.target.value)} placeholder="HH:mm" className="font-mono" dir="ltr" />
          </FieldBlock>
          <div className="md:col-span-2 space-y-1.5">
            <Label className="text-xs font-medium">{t("branchDistribution.optionalAttachmentEvidence")}</Label>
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
        <FieldBlock label={t("branchDistribution.courierHandoffNote")}>
          <Textarea value={draft.handoffNote} onChange={(event) => controller.setDraft("handoffNote", event.target.value)} className="min-h-24 resize-none" />
        </FieldBlock>
      </SectionCard>

      <SectionCard icon={PackageSearch} title={t("branchDistribution.stockAndCostContext")}>
        <SummaryGrid columns={3}>
          <SummaryItem label={t("branchDistribution.currentStock")} value={formatGrams(request.currentStockGrams)} />
          <div className="space-y-1.5 rounded-md border border-border/60 p-3">
            <Label className="text-xs">{t("branchDistribution.fefoBatchSelection")}</Label>
            <Select value={draft.selectedBatchId} onValueChange={(value) => controller.setDraft("selectedBatchId", value)}>
              <SelectTrigger className="w-full bg-background" aria-label={t("branchDistribution.fefoBatchSelection")}>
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
          <SummaryItem label={t("branchDistribution.expiryDate")} value={controller.selectedBatch?.expiryDate ?? "-"} />
          <SummaryItem label={t("branchDistribution.currentWac")} value={formatMoney(request.currentWac)} />
          <SummaryItem label={t("branchDistribution.transfervoucherReference")} value={request.transferVoucherReference} />
        </SummaryGrid>
      </SectionCard>

      <ValidationPanel
        title={t("branchDistribution.validationStates")}
        banner={
          validation.overRemaining ? (
            <StatusBanner
              tone="danger"
              title={t("branchDistribution.dispatchBlocked")}
              description={t("branchDistribution.resolveValidationErrorsBeforeConfirmingDispatch")}
            />
          ) : null
        }
        actions={
          <>
            <Button className="w-full gap-1.5" disabled={!validation.canConfirm || controller.confirming} onClick={handleConfirm}>
              <Save className="size-3.5" />
              {t("branchDistribution.confirmDispatch")}
            </Button>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory/branch-direct-distribution-queue">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("branchDistribution.cancel")}
              </a>
            </Button>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href={`#${request.transferVoucherReference}`}>
                <ReceiptText className="size-3.5" />
                {t("branchDistribution.viewTransfervoucher")}
              </a>
            </Button>
          </>
        }
      >
        <ValidationItem
          label={t("branchDistribution.cannotDispatchMoreThanApprovedRemaining")}
          ok={!validation.overRemaining}
          detail={validation.overRemaining ? t("branchDistribution.quantityExceedsApprovedRemainingQuantity") : t("branchDistribution.quantityIsWithinTheApprovedRemaining")}
        />
        <ValidationItem
          label={t("branchDistribution.cannotDispatchIfLineIsNot")}
          ok={!validation.notGmApproved}
          detail={validation.notGmApproved ? t("branchDistribution.lineIsNotGmApproved") : t("branchDistribution.lineIsGmApproved")}
        />
        <ValidationItem
          label={t("branchDistribution.cannotDispatchIfSourceIsNot")}
          ok={!validation.wrongSource}
          detail={validation.wrongSource ? t("branchDistribution.sourceLocationIsNotMainInventory") : t("branchDistribution.sourceLocationIsMainInventory")}
        />
        <ValidationItem
          label={t("branchDistribution.cannotDispatchZeroOrNegativeQuantity")}
          ok={!validation.zeroOrNegative}
          detail={validation.zeroOrNegative ? t("branchDistribution.enterAQuantityGreaterThanZero") : t("branchDistribution.quantityIsGreaterThanZero")}
        />
        <ValidationItem
          label={t("branchDistribution.selectedBatchCanCoverDispatch")}
          ok={!validation.overBatch}
          detail={validation.overBatch ? t("branchDistribution.quantityExceedsSelectedBatchAvailability") : t("branchDistribution.batchHasSufficientQuantity")}
        />
      </ValidationPanel>
    </PageContainer>
  );
}
