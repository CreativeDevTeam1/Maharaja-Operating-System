"use client";

import * as React from "react";
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Clock,
  Eye,
  FileWarning,
  Filter,
  PackageSearch,
  ReceiptText,
  Truck,
} from "lucide-react";
import {
  Badge,
  Button,
  DetailsPopoverGrid,
  DetailsPopoverItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Progress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStateRow,
  ViewDetailsPopover,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  FilterField,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageHeader,
  SearchInput,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TogglePill,
} from "@/components";
import { toneRowBg, useFactoryTranslation } from "../../../lib";
import { useBranchQueue } from "../application/use-branch-queue";
import { filterBranchQueue, summarizeBranchQueue } from "../domain/filters";
import { formatGrams } from "../domain/formatting";
import type { BranchQueueFilters, DirectLineStatus } from "../domain/types";
import { confirmationClass, confirmationLabel, priorityClass, priorityLabel, statusClass, statusLabel } from "./labels";

function fulfillmentPercent(approved: number, dispatched: number) {
  if (approved <= 0) return 0;
  return Math.min(100, Math.round((dispatched / approved) * 100));
}

export function BranchQueuePage() {
  const { t, dir, isRtl } = useFactoryTranslation();
  const queue = useBranchQueue();
  const [filters, setFilters] = React.useState<BranchQueueFilters>({
    branch: "all",
    sku: "",
    status: "all",
    partialOnly: false,
    waitingConfirmation: false,
    discrepancyOnly: false,
  });

  const filtered = React.useMemo(() => filterBranchQueue(queue.rows, filters), [queue.rows, filters]);
  const summary = React.useMemo(() => summarizeBranchQueue(filtered), [filtered]);
  const branches = React.useMemo(() => Array.from(new Set(queue.rows.map((line) => line.branchName))), [queue.rows]);

  function patch<K extends keyof BranchQueueFilters>(key: K, value: BranchQueueFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <PageContainer>
      <PageHeader
        icon={Boxes}
        iconTone="info"
        title={t("branchDistribution.branchDirectDistributionQueue")}
        description={t("branchDistribution.gmApprovedBranchRequestLinesAssigned")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory/branch-direct-distribution-queue/receipt-confirmation">
                <ReceiptText className="size-3.5" />
                {t("Receipt confirmation", "تأكيد الاستلام")}
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5" />
                {t("branchDistribution.backToInventory")}
              </a>
            </Button>
          </>
        }
      />

      <StatusBanner
        tone="info"
        icon={PackageSearch}
        title={t("branchDistribution.directDistributionScope")}
        description={t("branchDistribution.kitchenSourcedFinishedFoodAndSpice")}
      />

      {queue.actionError ? (
        <StatusBanner tone="danger" title={t("Could not close discrepancy", "تعذر إغلاق الاختلاف")} description={queue.actionError} />
      ) : null}

      <MiniKpiGrid>
        <MiniKpi label={t("branchDistribution.visibleDirectLines")} value={summary.total} />
        <MiniKpi label={t("branchDistribution.partialDispatches")} value={summary.partialCount} tone="warning" />
        <MiniKpi label={t("branchDistribution.confirmationDelays")} value={summary.delayedCount} tone="warning" />
        <MiniKpi label={t("branchDistribution.remainingQuantity")} value={formatGrams(summary.totalRemaining)} />
      </MiniKpiGrid>

      <SectionCard
        icon={Filter}
        title={t("branchDistribution.filters")}
        description={t("branchDistribution.filterByBranchSkuStatusPartial")}
        contentClassName="space-y-3"
      >
        <div className="grid min-w-0 gap-3 md:grid-cols-3">
          <FilterField label={t("branchDistribution.branch")} width="auto">
            <Select value={filters.branch} onValueChange={(value) => patch("branch", value)}>
              <SelectTrigger aria-label={t("branchDistribution.branchFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("branchDistribution.allBranches")}</SelectItem>
                {branches.map((branchName) => (
                  <SelectItem key={branchName} value={branchName}>
                    {branchName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label={t("branchDistribution.sku")} width="auto">
            <SearchInput
              value={filters.sku}
              onChange={(event) => patch("sku", event.target.value)}
              placeholder={t("branchDistribution.searchSku")}
              ariaLabel={t("branchDistribution.skuSearch")}
            />
          </FilterField>
          <FilterField label={t("branchDistribution.status")} width="auto">
            <Select value={filters.status} onValueChange={(value) => patch("status", value as DirectLineStatus | "all")}>
              <SelectTrigger aria-label={t("branchDistribution.statusFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("branchDistribution.allStatuses")}</SelectItem>
                <SelectItem value="GM_APPROVED">{t("branchDistribution.gmApproved")}</SelectItem>
                <SelectItem value="PARTIALLY_DISPATCHED">{t("branchDistribution.partiallyDispatched")}</SelectItem>
                <SelectItem value="DISPATCHED">{t("branchDistribution.dispatched")}</SelectItem>
                <SelectItem value="DISCREPANCY">{t("branchDistribution.discrepancy")}</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </div>

        <Separator />

        <div className="flex flex-wrap items-center gap-4">
          <TogglePill label={t("branchDistribution.partialOnly")} checked={filters.partialOnly} onCheckedChange={(checked) => patch("partialOnly", checked)} />
          <TogglePill label={t("branchDistribution.waitingConfirmation")} checked={filters.waitingConfirmation} onCheckedChange={(checked) => patch("waitingConfirmation", checked)} />
          <TogglePill label={t("branchDistribution.discrepancyOnly")} checked={filters.discrepancyOnly} onCheckedChange={(checked) => patch("discrepancyOnly", checked)} />
        </div>
      </SectionCard>

      <SectionCard
        icon={Truck}
        title={t("branchDistribution.gmApprovedDirectDistributionLines")}
        description={t(`${summary.discrepancyCount} discrepancy line(s) require review.`, `${summary.discrepancyCount} سطر اختلاف يحتاج إلى مراجعة.`)}
        contentPadding="bare"
      >
          <DataTableScroll>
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
                  <TableHead className="min-w-32">{t("branchDistribution.prioritySla")}</TableHead>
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
                      <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{line.branchRequestId}</TableCell>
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
                            aria-label={`${fulfillmentPercent(line.approvedQuantityGrams, line.dispatchedQuantityGrams)}% complete toward full delivery`}
                            value={fulfillmentPercent(line.approvedQuantityGrams, line.dispatchedQuantityGrams)}
                            className="h-1.5"
                          />
                          <p className="text-[11px] text-muted-foreground">
                            {fulfillmentPercent(line.approvedQuantityGrams, line.dispatchedQuantityGrams)}% complete
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", statusClass(line.status))}>
                          {statusLabel(line.status, t)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <p className={cn("text-xs font-semibold", priorityClass(line.priority))}>{priorityLabel(line.priority, t)}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                            <Clock className="size-3" />
                            {line.waitingHours}/{line.slaHours} h
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{line.lastUpdate}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", confirmationClass(line.branchConfirmationStatus))}>
                          {confirmationLabel(line.branchConfirmationStatus, t)}
                        </Badge>
                      </TableCell>
                      <TableActionCell actionCount={5}>
                        <ViewDetailsPopover
                          trigger={<TableActionButton label={t("branchDistribution.viewLineDetails")}><Eye className="size-3" /></TableActionButton>}
                          title={t("branchDistribution.viewLineDetails")}
                          description={line.branchRequestId}
                          closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                          align={isRtl ? "start" : "end"}
                          dir={dir}
                        >
                          <DetailsPopoverGrid>
                            <DetailsPopoverItem label={t("branchDistribution.branchRequestId")} value={<bdi>{line.branchRequestId}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsPopoverItem label={t("branchDistribution.branchName")} value={line.branchName} />
                            <DetailsPopoverItem wide label={t("branchDistribution.sku")} value={line.sku} />
                            <DetailsPopoverItem label={t("branchDistribution.classification")} value={line.classification} />
                            <DetailsPopoverItem label={t("branchDistribution.sourceLocation")} value={line.sourceLocation} />
                            <DetailsPopoverItem label={t("branchDistribution.approvedQuantityInGrams")} value={formatGrams(line.approvedQuantityGrams)} valueClassName="font-mono tabular-nums" />
                            <DetailsPopoverItem label={t("branchDistribution.dispatchedQuantity")} value={formatGrams(line.dispatchedQuantityGrams)} valueClassName="font-mono tabular-nums" />
                            <DetailsPopoverItem label={t("branchDistribution.remainingQuantity")} value={formatGrams(remaining)} valueClassName="font-mono tabular-nums" />
                            <DetailsPopoverItem label={t("branchDistribution.status")} value={statusLabel(line.status, t)} />
                            <DetailsPopoverItem label={t("branchDistribution.prioritySla")} value={`${priorityLabel(line.priority, t)} · ${line.waitingHours}/${line.slaHours} h`} />
                            <DetailsPopoverItem wide label={t("branchDistribution.branchConfirmationStatus")} value={confirmationLabel(line.branchConfirmationStatus, t)} />
                          </DetailsPopoverGrid>
                        </ViewDetailsPopover>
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
                          onClick={() => void queue.closeDiscrepancy(line.branchRequestId)}
                        >
                          <CheckCircle2 className="size-3" />
                        </TableActionButton>
                        <ViewDetailsPopover
                          trigger={<TableActionButton label={t("branchDistribution.viewTransfervoucher")}><ReceiptText className="size-3" /></TableActionButton>}
                          title={t("branchDistribution.viewTransfervoucher")}
                          description={line.transferVoucherId}
                          closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                          align={isRtl ? "start" : "end"}
                          dir={dir}
                        >
                          <DetailsPopoverGrid>
                            <DetailsPopoverItem wide label={t("Transfer voucher", "سند التحويل")} value={<bdi>{line.transferVoucherId}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsPopoverItem label={t("branchDistribution.branchRequestId")} value={<bdi>{line.branchRequestId}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsPopoverItem label={t("branchDistribution.sourceLocation")} value={line.sourceLocation} />
                            <DetailsPopoverItem label={t("branchDistribution.dispatchedQuantity")} value={formatGrams(line.dispatchedQuantityGrams)} valueClassName="font-mono tabular-nums" />
                          </DetailsPopoverGrid>
                        </ViewDetailsPopover>
                        <ViewDetailsPopover
                          trigger={<TableActionButton label={t("branchDistribution.viewDeliveryRecord_2")}><FileWarning className="size-3" /></TableActionButton>}
                          title={t("branchDistribution.viewDeliveryRecord")}
                          description={line.deliveryRecordId}
                          closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                          align={isRtl ? "start" : "end"}
                          dir={dir}
                        >
                          <DetailsPopoverGrid>
                            <DetailsPopoverItem wide label={t("Delivery record", "سجل التسليم")} value={<bdi>{line.deliveryRecordId}</bdi>} valueClassName="font-mono text-xs" />
                            <DetailsPopoverItem label={t("branchDistribution.branchName")} value={line.branchName} />
                            <DetailsPopoverItem label={t("branchDistribution.branchConfirmationStatus")} value={confirmationLabel(line.branchConfirmationStatus, t)} />
                            <DetailsPopoverItem label={t("branchDistribution.lastUpdate")} value={line.lastUpdate} />
                          </DetailsPopoverGrid>
                        </ViewDetailsPopover>
                      </TableActionCell>
                    </TableRow>
                  );
                }) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
      </SectionCard>
    </PageContainer>
  );
}
