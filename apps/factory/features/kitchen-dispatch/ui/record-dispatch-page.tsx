"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  PackageCheck,
  ReceiptText,
  Send,
  Search,
  Truck,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { ProtectedRoute } from "@maharaja/auth";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
  SummaryGrid,
  SummaryItem,
} from "@/components";
import { formatDate, formatDateTime, shortId, useFactoryTranslation } from "../../../lib";
import { formatGrams } from "../domain/formatting";
import { useKitchenDispatch } from "../application/use-kitchen-dispatch";

export function RecordDispatchPage({
  initialRequestId = "",
  embedded = false,
  lastUpdateTime,
  onCompleted,
}: {
  initialRequestId?: string;
  embedded?: boolean;
  lastUpdateTime?: string;
  onCompleted?: () => void;
}) {
  const { t } = useFactoryTranslation();
  const router = useRouter();
  const controller = useKitchenDispatch(initialRequestId);
  const [draftRequestId, setDraftRequestId] = React.useState(controller.requestId || initialRequestId);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setDraftRequestId(controller.requestId || initialRequestId);
    });
    return () => {
      active = false;
    };
  }, [controller.requestId, initialRequestId]);

  async function handleLoad() {
    const nextPickList = await controller.load(draftRequestId);
    if (nextPickList) {
      setDraftRequestId(nextPickList.requestId);
    }
  }

  async function handleDispatch() {
    const result = await controller.dispatch();
    if (result) {
      if (embedded) onCompleted?.();
      else router.push(`/dashboard/inventory/kitchen-dispatch-queue/dispatch-result?requestId=${encodeURIComponent(controller.requestId)}`);
    }
  }

  const totalApproved = controller.pickList?.lines.reduce((sum, line) => sum + line.approvedQtyG, 0) ?? 0;
  const totalRequested = controller.pickList?.lines.reduce((sum, line) => sum + line.requestedQtyG, 0) ?? 0;
  const totalPicked = controller.pickList?.lines.reduce(
    (sum, line) => sum + line.batches.reduce((batchSum, batch) => batchSum + batch.pickedQtyG, 0),
    0,
  ) ?? 0;
  const earliestExpiry = controller.pickList?.lines
    .flatMap((line) => line.batches.map((batch) => batch.expiryDate))
    .filter(Boolean)
    .sort()[0];

  return (
    <ProtectedRoute check={{ allOf: ["kitchen_requests.dispatch"] }}>
    <PageContainer padded={!embedded}>
      {!embedded ? <PageHeader
        icon={Truck}
        iconTone="info"
        title={t("kitchenDispatch.recordKitchenDispatch")}
        description={t("kitchenDispatch.loadTheRequestPickListThenConfirmDispatch")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/inventory/kitchen-dispatch-queue">
              <ArrowLeft className="size-3.5" />
              {t("kitchenDispatch.backToKitchenDispatchQueue")}
            </Link>
          </Button>
        }
      /> : null}

      {controller.error ? (
        <StatusBanner
          tone="danger"
          title={t("kitchenDispatch.requestCouldNotBeLoaded")}
          description={controller.error}
        />
      ) : null}

      {!embedded ? <SectionCard
        icon={Search}
        title={t("kitchenDispatch.loadRequest")}
        description={t("kitchenDispatch.enterTheRequestIdToFetchTheFefoPickList")}
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              {t("kitchenDispatch.requestId")}
            </label>
            <Input
              value={draftRequestId}
              onChange={(event) => setDraftRequestId(event.target.value)}
              placeholder={t("kitchenDispatch.requestIdPlaceholder")}
              className="font-mono"
              dir="ltr"
            />
          </div>
          <Button className="gap-1.5" onClick={handleLoad} disabled={controller.loading}>
            {controller.loading ? <Loader2 className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
            {t("kitchenDispatch.loadPickList")}
          </Button>
        </div>
      </SectionCard> : null}

      {controller.pickList ? (
        <>
          <SectionCard
            icon={PackageCheck}
            title={t("kitchenDispatch.pickListPreview")}
            description={t("kitchenDispatch.fefoPreviewShowsBatchConsumptionBeforeDispatch")}
          >
            <SummaryGrid columns={4}>
              <SummaryItem label={t("kitchenDispatch.requestId")} value={controller.pickList.requestId} />
              <SummaryItem label={t("kitchenDispatch.requestLines")} value={controller.pickList.lines.length} />
              <SummaryItem label={t("kitchenDispatch.approvedQuantity")} value={formatGrams(totalApproved)} />
              <SummaryItem label={t("kitchenDispatch.totalRequestedQuantity")} value={formatGrams(totalRequested)} />
              <SummaryItem label={t("kitchenDispatch.totalPickedQuantity")} value={formatGrams(totalPicked)} />
              <SummaryItem label={t("kitchenDispatch.lastUpdateTime")} value={lastUpdateTime ? formatDateTime(lastUpdateTime) : "—"} />
              <SummaryItem label={t("kitchenDispatch.earliestExpiry")} value={earliestExpiry ? formatDate(earliestExpiry) : "—"} />
              <SummaryItem label={t("kitchenDispatch.dispatchVoucherId")} value={controller.result?.dispatchVoucherId ?? t("kitchenDispatch.notGeneratedYet")} />
            </SummaryGrid>
          </SectionCard>

          <SectionCard
            icon={ReceiptText}
            title={t("kitchenDispatch.fefoBatchBreakdown")}
            description={t("kitchenDispatch.availableQuantityAndPickedQuantityPerBatch")}
            contentPadding="bare"
          >
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-44 ps-4">{t("kitchenDispatch.lineId")}</TableHead>
                    <TableHead className="min-w-44">{t("kitchenDispatch.skuId")}</TableHead>
                    <TableHead className="min-w-36">{t("kitchenDispatch.sourceLocationId")}</TableHead>
                    <TableHead className="min-w-32">{t("kitchenDispatch.requestedQty")}</TableHead>
                    <TableHead className="min-w-32">{t("kitchenDispatch.approvedQty")}</TableHead>
                    <TableHead className="min-w-36">{t("kitchenDispatch.pickedQty")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {controller.pickList.lines.map((line) => {
                    const pickedQty = line.batches.reduce((sum, batch) => sum + batch.pickedQtyG, 0);
                    return (
                      <React.Fragment key={line.lineId}>
                        <TableRow>
                          <TableCell className="ps-4 font-mono text-xs">{shortId(line.lineId)}</TableCell>
                          <TableCell className="text-xs">{line.skuName ?? shortId(line.skuId, "SKU")}</TableCell>
                          <TableCell className="font-mono text-xs">{line.sourceLocationId}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.requestedQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.approvedQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(pickedQty)}</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell colSpan={6} className="px-0 py-0">
                            <div className="border-t border-border/60 bg-muted/20 px-4 py-3">
                              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {t("kitchenDispatch.batchConsumption")}
                              </p>
                              <div className="overflow-x-auto">
                                <Table>
                                  <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                      <TableHead className="min-w-44">{t("kitchenDispatch.batchId")}</TableHead>
                                      <TableHead className="min-w-28">{t("kitchenDispatch.expiryDate")}</TableHead>
                                      <TableHead className="min-w-32">{t("kitchenDispatch.availableQty")}</TableHead>
                                      <TableHead className="min-w-32">{t("kitchenDispatch.pickedQty")}</TableHead>
                                      <TableHead className="min-w-28">{t("kitchenDispatch.unitCost")}</TableHead>
                                      <TableHead className="min-w-40">{t("kitchenDispatch.receivedAt")}</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {line.batches.map((batch) => (
                                      <TableRow key={batch.batchId}>
                                        <TableCell className="font-mono text-xs">{shortId(batch.batchId, "BAT")}</TableCell>
                                        <TableCell className="font-mono text-xs">{formatDate(batch.expiryDate)}</TableCell>
                                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(batch.availableQtyG)}</TableCell>
                                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(batch.pickedQtyG)}</TableCell>
                                        <TableCell className="font-mono text-xs tabular-nums">{batch.unitCostPerG.toFixed(4)}</TableCell>
                                        <TableCell className="font-mono text-xs">{formatDateTime(batch.receivedAt)}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>

          <SectionCard
            icon={Send}
            title={t("kitchenDispatch.confirmDispatch")}
            description={t("kitchenDispatch.dispatchWillCreateRequestStatusAndVoucher")}
            contentClassName="space-y-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="gap-1.5" onClick={handleDispatch} disabled={controller.dispatching}>
                {controller.dispatching ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                {t("kitchenDispatch.confirmDispatch")}
              </Button>
              {!embedded ? <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/kitchen-dispatch-queue/dispatch-result">
                  <ReceiptText className="size-3.5" />
                  {t("kitchenDispatch.openLatestDispatchResult")}
                </Link>
              </Button> : null}
            </div>
            <Separator />
            <p className="text-xs text-muted-foreground">{t("kitchenDispatch.dispatchEndpointCreatesOneRequestRecord")}</p>
          </SectionCard>
        </>
      ) : null}

      {!controller.pickList && !controller.loading ? (
        <SectionCard
          icon={PackageCheck}
          title={t("kitchenDispatch.noPickListLoaded")}
          description={t("kitchenDispatch.loadARealRequestIdToPreviewTheFefo")}
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline" className="h-5 text-[10px]">
              {t("kitchenDispatch.awaitingRequest")}
            </Badge>
            {t("kitchenDispatch.enterARealBackendRequestId")}
          </div>
        </SectionCard>
      ) : null}
    </PageContainer>
    </ProtectedRoute>
  );
}
