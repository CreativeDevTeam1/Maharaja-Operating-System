"use client";

import * as React from "react";
import {
  Boxes,
  CheckCircle2,
  Clock,
  Eye,
  FileWarning,
  PackageSearch,
  ReceiptText,
  Truck,
} from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeaderFilters,
  CardHeaderLayout,
  DetailsDialogGrid,
  DetailsDialogItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Progress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStateRow,
  Textarea,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  ConfirmDialog,
  DataTableScroll,
  FieldBlock,
  FilterField,
  PageContainer,
  PageHeader,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
} from "@/components";
import { shortId, toneRowBg, useFactoryTranslation } from "../../../lib";
import { useBranchQueue } from "../application/use-branch-queue";
import { filterBranchQueue, summarizeBranchQueue } from "../domain/filters";
import { formatGrams } from "../domain/formatting";
import type { BranchQueueFilters } from "../domain/types";
import { BranchMegaFilter } from "./branch-mega-filter";
import { confirmationClass, confirmationLabel, statusClass, statusLabel } from "./labels";

function fulfillmentPercent(approved: number, dispatched: number) {
  if (approved <= 0) return 0;
  return Math.min(100, Math.round((dispatched / approved) * 100));
}

export function BranchQueuePage() {
  const { t, dir } = useFactoryTranslation();
  const queue = useBranchQueue();
  const [filters, setFilters] = React.useState<BranchQueueFilters>({
    branch: "all",
    sku: "",
    status: "all",
    partialOnly: false,
    waitingConfirmation: false,
    discrepancyOnly: false,
  });
  const [closePrompt, setClosePrompt] = React.useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = React.useState("");

  async function confirmCloseDiscrepancy() {
    const note = resolutionNote.trim();
    if (!closePrompt || !note) {
      throw new Error(t("A resolution note is required.", "ملاحظة الحل مطلوبة."));
    }
    await queue.closeDiscrepancy(closePrompt, note);
    setClosePrompt(null);
  }

  const filtered = React.useMemo(() => filterBranchQueue(queue.rows, filters), [queue.rows, filters]);
  const summary = React.useMemo(() => summarizeBranchQueue(filtered), [filtered]);
  const branches = React.useMemo(() => Array.from(new Set(queue.rows.map((line) => line.branchName))), [queue.rows]);

  function patch<K extends keyof BranchQueueFilters>(key: K, value: BranchQueueFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  /**
   * Commits the mega filter's staged advanced dimensions. Branch stays under
   * the header control, so it is preserved here.
   */
  function applyAdvanced(next: Omit<BranchQueueFilters, "branch">) {
    setFilters((current) => ({ ...next, branch: current.branch }));
  }

  return (
    <PageContainer>
      <PageHeader
        icon={Boxes}
        iconTone="info"
        title={t("branchDistribution.branchDirectDistributionQueue")}
        description={t("branchDistribution.gmApprovedBranchRequestLinesAssigned")}
      />

      {queue.actionError ? (
        <StatusBanner tone="danger" title={t("Could not close discrepancy", "تعذر إغلاق الاختلاف")} description={queue.actionError} />
      ) : null}

      <Card>
        <CardHeaderLayout
          leading={<Truck aria-hidden="true" className="size-4 text-muted-foreground" />}
          title={t("branchDistribution.gmApprovedDirectDistributionLines")}
          description={t(
            `Showing ${filtered.length} of ${queue.rows.length} lines. ${summary.discrepancyCount} discrepancy line(s) require review.`,
            `عرض ${filtered.length} من ${queue.rows.length} صنف. ${summary.discrepancyCount} صنف به اختلاف يحتاج إلى مراجعة.`,
          )}
          controlsLabel={t("branchDistribution.filters")}
          controls={
            <CardHeaderFilters columns={2} aria-label={t("branchDistribution.filters")}>
              <FilterField label={t("branchDistribution.branch")} width="auto">
                <Select value={filters.branch} onValueChange={(value) => patch("branch", value)}>
                  <SelectTrigger aria-label={t("branchDistribution.branchFilter")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("branchDistribution.allBranches")}</SelectItem>
                    {branches.map((branchName) => (
                      <SelectItem key={branchName} value={branchName}>{branchName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
              <BranchMegaFilter filters={filters} onApply={applyAdvanced} />
            </CardHeaderFilters>
          }
        />
        <CardContent className="p-0">
          <DataTableScroll
            divider
            printable
            title={t("branchDistribution.gmApprovedDirectDistributionLines")}
            filterSummary={t(
              `Branch: ${filters.branch === "all" ? "All" : filters.branch} · Status: ${filters.status === "all" ? "All" : filters.status}${filters.discrepancyOnly ? " · Discrepancies only" : ""}${filters.partialOnly ? " · Partial only" : ""}${filters.waitingConfirmation ? " · Awaiting confirmation" : ""}`,
              `الفرع: ${filters.branch === "all" ? "الكل" : filters.branch} · الحالة: ${filters.status === "all" ? "الكل" : filters.status}${filters.discrepancyOnly ? " · الاختلافات فقط" : ""}${filters.partialOnly ? " · الجزئي فقط" : ""}${filters.waitingConfirmation ? " · بانتظار التأكيد" : ""}`,
            )}
            totals={t(
              `${summary.total} lines · ${formatGrams(summary.totalRemaining)} remaining to dispatch`,
              `${summary.total} صنف · ${formatGrams(summary.totalRemaining)} متبقٍ للصرف`,
            )}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-36 ps-4">{t("branchDistribution.branchRequestId")}</TableHead>
                  <TableHead className="min-w-40">{t("branchDistribution.branchName")}</TableHead>
                  <TableHead className="min-w-44">{t("branchDistribution.sku")}</TableHead>
                  <TableHead className="min-w-48">{t("branchDistribution.classification")}</TableHead>
                  <TableHead className="min-w-40">{t("branchDistribution.approvedQuantityInGrams")}</TableHead>
                  <TableHead className="min-w-36">{t("branchDistribution.dispatchedQuantity")}</TableHead>
                  <TableHead className="min-w-36">{t("branchDistribution.remainingQuantity")}</TableHead>
                  <TableHead className="min-w-36">{t("branchDistribution.status")}</TableHead>
                  <TableHead className="min-w-32">{t("branchDistribution.sla")}</TableHead>
                  <TableHead className="min-w-32">{t("branchDistribution.lastUpdate")}</TableHead>
                  <TableHead className="min-w-44">{t("branchDistribution.branchConfirmationStatus")}</TableHead>
                  <TableActionHead actionCount={5}>{t("branchDistribution.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.status === "loading" ? (
                  <TableStateRow colSpan={12} state="loading">{t("common.loadingRows")}</TableStateRow>
                ) : null}
                {queue.status === "error" ? (
                  <TableStateRow colSpan={12} state="error">{queue.error}</TableStateRow>
                ) : null}
                {queue.status === "ready" && filtered.length === 0 ? (
                  <TableStateRow colSpan={12}>{t("branchDistribution.noLinesMatchTheCurrentFilters")}</TableStateRow>
                ) : null}
                {queue.status === "ready" ? filtered.map((line) => {
                  const remaining = Math.max(line.approvedQuantityGrams - line.dispatchedQuantityGrams, 0);
                  const isPartial = line.status === "PARTIALLY_DISPATCHED";
                  const isDelayed = line.branchConfirmationStatus === "DELAYED";
                  const hasDiscrepancy = line.status === "DISCREPANCY" || line.branchConfirmationStatus === "DISCREPANCY";

                  return (
                    <TableRow
                      key={line.branchRequestId}
                      className={cn(
                        isPartial && toneRowBg.warning,
                        isDelayed && toneRowBg.warning,
                        hasDiscrepancy && toneRowBg.danger,
                      )}
                    >
                      <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{shortId(line.branchRequestId, "BR")}</TableCell>
                      <TableCell className="font-medium">{line.branchName}</TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                          <span className="text-sm text-foreground">{line.sku}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="h-5 border-info/30 bg-info/10 text-[10px] text-info-foreground dark:text-info-foreground">
                          DIRECT_DISTRIBUTION
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.approvedQuantityGrams)}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(line.dispatchedQuantityGrams)}</TableCell>
                      <TableCell>
                        <div className="min-w-36 space-y-1">
                          <span className="rounded-md bg-info/10 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-info-foreground dark:text-info-foreground">
                            {formatGrams(remaining)}
                          </span>
                          <Progress
                            aria-label={t("dispatch.percentCompleteAria", { percent: fulfillmentPercent(line.approvedQuantityGrams, line.dispatchedQuantityGrams) })}
                            value={fulfillmentPercent(line.approvedQuantityGrams, line.dispatchedQuantityGrams)}
                            className="h-1.5"
                          />
                          <p className="text-[11px] text-muted-foreground">
                            {t("dispatch.percentComplete", { percent: fulfillmentPercent(line.approvedQuantityGrams, line.dispatchedQuantityGrams) })}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", statusClass(line.status))}>
                          {statusLabel(line.status, t)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <p className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                          <Clock className="size-3" />
                          {line.waitingHours}/{line.slaHours} h
                        </p>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{line.lastUpdate}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", confirmationClass(line.branchConfirmationStatus))}>
                          {confirmationLabel(line.branchConfirmationStatus, t)}
                        </Badge>
                      </TableCell>
                      <TableActionCell actionCount={5}>
                        <ViewDetailsDialog
                          trigger={<TableActionButton label={t("branchDistribution.viewLineDetails")}><Eye className="size-3" /></TableActionButton>}
                          title={t("branchDistribution.viewLineDetails")}
                          description={shortId(line.branchRequestId, "BR")}
                          closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                          dir={dir}
                        >
                          <DetailsDialogGrid>
                            <DetailsDialogItem label={t("branchDistribution.branchRequestId")} value={<bdi>{shortId(line.branchRequestId, "BR")}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsDialogItem label={t("branchDistribution.branchName")} value={line.branchName} />
                            <DetailsDialogItem wide label={t("branchDistribution.sku")} value={line.sku} />
                            <DetailsDialogItem label={t("branchDistribution.classification")} value={line.classification} />
                            <DetailsDialogItem label={t("branchDistribution.sourceLocation")} value={line.sourceLocation} />
                            <DetailsDialogItem label={t("branchDistribution.approvedQuantityInGrams")} value={formatGrams(line.approvedQuantityGrams)} valueClassName="font-mono tabular-nums" />
                            <DetailsDialogItem label={t("branchDistribution.dispatchedQuantity")} value={formatGrams(line.dispatchedQuantityGrams)} valueClassName="font-mono tabular-nums" />
                            <DetailsDialogItem label={t("branchDistribution.remainingQuantity")} value={formatGrams(remaining)} valueClassName="font-mono tabular-nums" />
                            <DetailsDialogItem label={t("branchDistribution.status")} value={statusLabel(line.status, t)} />
                            <DetailsDialogItem label={t("branchDistribution.sla")} value={`${line.waitingHours}/${line.slaHours} h`} />
                            <DetailsDialogItem wide label={t("branchDistribution.branchConfirmationStatus")} value={confirmationLabel(line.branchConfirmationStatus, t)} />
                          </DetailsDialogGrid>
                        </ViewDetailsDialog>
                        <TableActionButton
                          label={t("branchDistribution.recordBranchDispatch")}
                          variant="default"
                          disabled={hasDiscrepancy}
                          asChild={!hasDiscrepancy}
                        >
                          {hasDiscrepancy ? (
                            <Truck className="size-3" />
                          ) : (
                            <a href={`/dashboard/inventory/branch-direct-distribution-queue/record-dispatch?requestId=${encodeURIComponent(line.branchRequestId)}`}>
                              <Truck className="size-3" />
                            </a>
                          )}
                        </TableActionButton>
                        <TableActionButton
                          label={t("Close discrepancy", "إغلاق الاختلاف")}
                          variant="default"
                          disabled={!hasDiscrepancy || queue.closingDiscrepancy === line.branchRequestId}
                          loading={queue.closingDiscrepancy === line.branchRequestId}
                          onClick={() => { setResolutionNote(""); setClosePrompt(line.branchRequestId); }}
                        >
                          <CheckCircle2 className="size-3" />
                        </TableActionButton>
                        <ViewDetailsDialog
                          trigger={<TableActionButton label={t("branchDistribution.viewTransfervoucher")}><ReceiptText className="size-3" /></TableActionButton>}
                          title={t("branchDistribution.viewTransfervoucher")}
                          description={line.transferVoucherId}
                          closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                          dir={dir}
                        >
                          <DetailsDialogGrid>
                            <DetailsDialogItem wide label={t("Transfer voucher", "سند التحويل")} value={<bdi>{line.transferVoucherId}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsDialogItem label={t("branchDistribution.branchRequestId")} value={<bdi>{shortId(line.branchRequestId, "BR")}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsDialogItem label={t("branchDistribution.sourceLocation")} value={line.sourceLocation} />
                            <DetailsDialogItem label={t("branchDistribution.dispatchedQuantity")} value={formatGrams(line.dispatchedQuantityGrams)} valueClassName="font-mono tabular-nums" />
                          </DetailsDialogGrid>
                        </ViewDetailsDialog>
                        <ViewDetailsDialog
                          trigger={<TableActionButton label={t("branchDistribution.viewDeliveryRecord_2")}><FileWarning className="size-3" /></TableActionButton>}
                          title={t("branchDistribution.viewDeliveryRecord")}
                          description={shortId(line.deliveryRecordId, "DLV")}
                          closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                          dir={dir}
                        >
                          <DetailsDialogGrid>
                            <DetailsDialogItem wide label={t("Delivery record", "سجل التسليم")} value={<bdi>{shortId(line.deliveryRecordId, "DLV")}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsDialogItem label={t("branchDistribution.branchName")} value={line.branchName} />
                            <DetailsDialogItem label={t("branchDistribution.branchConfirmationStatus")} value={confirmationLabel(line.branchConfirmationStatus, t)} />
                            <DetailsDialogItem label={t("branchDistribution.lastUpdate")} value={line.lastUpdate} />
                          </DetailsDialogGrid>
                        </ViewDetailsDialog>
                      </TableActionCell>
                    </TableRow>
                  );
                }) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={closePrompt !== null}
        onOpenChange={(open) => {
          if (!open) {
            setClosePrompt(null);
            setResolutionNote("");
          }
        }}
        title={t("Close discrepancy", "إغلاق الاختلاف")}
        description={t(
          "Record how this discrepancy was resolved before closing it.",
          "سجّل كيفية حل هذا الاختلاف قبل إغلاقه.",
        )}
        confirmLabel={t("Close discrepancy", "إغلاق الاختلاف")}
        cancelLabel={t("Cancel", "إلغاء")}
        onConfirm={confirmCloseDiscrepancy}
      >
        <FieldBlock label={t("Resolution note", "ملاحظة الحل")} required>
          <Textarea
            className="min-h-24"
            value={resolutionNote}
            onChange={(event) => setResolutionNote(event.target.value)}
            placeholder={t(
              "What was found and how was it resolved?",
              "ما الذي تم التوصل إليه وكيف تم حله؟",
            )}
          />
        </FieldBlock>
      </ConfirmDialog>
    </PageContainer>
  );
}
