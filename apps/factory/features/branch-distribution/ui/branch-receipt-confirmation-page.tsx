"use client";

import { Fragment } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ClipboardCheck, Truck } from "lucide-react";
import {
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
} from "@/components";
import { backendValueLabel, shortId, useFactoryTranslation, useLocationNames } from "../../../lib";
import { formatGrams } from "../domain/formatting";
import { useBranchReceiptConfirmation } from "../application/use-branch-receipt-confirmation";

function totalDispatched(lines: Array<{ dispatchedQtyG: number | null; approvedQtyG: number | null }>) {
  return lines.reduce((sum, line) => sum + (line.dispatchedQtyG ?? line.approvedQtyG ?? 0), 0);
}

function lineDispatched(line: { dispatchedQtyG: number | null; approvedQtyG: number | null }) {
  return line.dispatchedQtyG ?? line.approvedQtyG ?? 0;
}

export function BranchReceiptConfirmationPage() {
  const { t } = useFactoryTranslation();
  const { resolve: resolveLocation } = useLocationNames();
  const queue = useBranchReceiptConfirmation();

  if (queue.status === "loading") return <PageLoading variant="table" />;

  return (
    <PageContainer>
      <PageHeader
        icon={ClipboardCheck}
        iconTone="success"
        title={t("Branch receipt confirmation", "تأكيد استلام الفرع")}
        description={t("Confirm dispatched branch requests after physical receipt.", "أكد طلبات الفروع المصروفة بعد الاستلام الفعلي.")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/inventory/branch-direct-distribution-queue">
              <ArrowLeft className="size-3.5" />
              {t("branchDistribution.backToBranchQueue")}
            </Link>
          </Button>
        }
      />

      {queue.status === "error" ? (
        <StatusBanner tone="danger" title={t("Branch receipts could not be loaded", "تعذر تحميل استلامات الفروع")} description={queue.error} />
      ) : null}

      {queue.actionError ? (
        <StatusBanner tone="danger" title={t("Branch receipt could not be confirmed", "تعذر تأكيد استلام الفرع")} description={queue.actionError} />
      ) : null}

      <SectionCard
        icon={Truck}
        title={t("Dispatched branch requests", "طلبات الفروع المصروفة")}
        description={t("Edit received quantities before confirming. A mismatch opens discrepancy review in the backend.", "عدّل الكميات المستلمة قبل التأكيد. الاختلاف يفتح مراجعة اختلاف في الخلفية.")}
        contentPadding="bare"
      >
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="ps-4">{t("branchDistribution.branchRequestId")}</TableHead>
                <TableHead>{t("branchDistribution.branch")}</TableHead>
                <TableHead>{t("branchDistribution.status")}</TableHead>
                <TableHead>{t("Request lines", "أصناف الطلب")}</TableHead>
                <TableHead>{t("branchDistribution.dispatchedQuantity")}</TableHead>
                <TableHead>{t("branchDistribution.transfervoucherReference")}</TableHead>
                <TableActionHead actionCount={1}>{t("branchDistribution.actions")}</TableActionHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.rows.map((request) => (
                <Fragment key={request.id}>
                  <TableRow key={request.id}>
                    <TableCell className="ps-4 font-mono text-xs">{shortId(request.id, "BR")}</TableCell>
                    <TableCell>{request.externalRequestNumber ?? resolveLocation(request.branchLocationId)}</TableCell>
                    <TableCell>{backendValueLabel(request.status, t)}</TableCell>
                    <TableCell className="font-mono text-xs">{request.lines.length}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(totalDispatched(request.lines))}</TableCell>
                    <TableCell className="font-mono text-xs">{shortId(request.dispatchVoucherId, "TV")}</TableCell>
                    <TableActionCell actionCount={1}>
                      <TableActionButton
                        label={t("Confirm receipt", "تأكيد الاستلام")}
                        variant="default"
                        loading={queue.confirming === request.id}
                        onClick={() => void queue.confirm(request)}
                      >
                        <CheckCircle2 className="size-3" />
                      </TableActionButton>
                    </TableActionCell>
                  </TableRow>
                  <TableRow key={`${request.id}-lines`}>
                    <TableCell colSpan={7} className="bg-muted/20 px-4 py-3">
                      <div className="rounded-md border border-border/60 bg-background">
                        <DataTableScroll divider={false}>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("Line ID", "رقم الصنف")}</TableHead>
                              <TableHead>{t("branchDistribution.sku")}</TableHead>
                              <TableHead>{t("branchDistribution.dispatchedQuantity")}</TableHead>
                              <TableHead>{t("branchDistribution.receivedQuantity")}</TableHead>
                              <TableHead>{t("branchDistribution.discrepancyQuantity")}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {request.lines.map((line) => {
                              const dispatched = lineDispatched(line);
                              const received = Number(queue.receivedQtyByLineId[line.id] ?? dispatched);
                              const variance = Number.isFinite(received) ? received - dispatched : 0;
                              return (
                                <TableRow key={line.id}>
                                  <TableCell className="font-mono text-xs">{shortId(line.id)}</TableCell>
                                  <TableCell className="text-xs">{line.skuName ?? shortId(line.skuId, "SKU")}</TableCell>
                                  <TableCell className="font-mono text-xs">{formatGrams(dispatched)}</TableCell>
                                  <TableCell>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="1"
                                      className="h-8 w-32 font-mono"
                                      value={queue.receivedQtyByLineId[line.id] ?? String(dispatched)}
                                      onChange={(event) => queue.updateReceivedQty(line.id, event.target.value)}
                                      dir="ltr"
                                      aria-label={t("Received quantity", "الكمية المستلمة")}
                                    />
                                  </TableCell>
                                  <TableCell className="font-mono text-xs">{formatGrams(Math.abs(variance))}</TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                        </DataTableScroll>
                      </div>
                    </TableCell>
                  </TableRow>
                </Fragment>
              ))}
              {queue.rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-sm text-muted-foreground">
                    {t("No dispatched branch requests are waiting for receipt.", "لا توجد طلبات فروع مصروفة بانتظار الاستلام.")}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>
    </PageContainer>
  );
}
