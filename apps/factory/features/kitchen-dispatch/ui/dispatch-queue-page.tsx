"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Clock,
  Eye,
  FileWarning,
  Filter,
  PackageSearch,
  ReceiptText,
  Send,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStateRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ViewDetailsPopover,
  Progress,
} from "@maharaja/ui";
import { ProtectedRoute } from "@maharaja/auth";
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
  StickyActionsCell,
  StickyActionsHead,
  TableActionButton,
  TogglePill,
} from "@/components";
import { useFactoryTranslation, useLocationNames } from "../../../lib";
import { useDispatchQueue } from "../application/use-dispatch-queue";
import { filterDispatchQueue, summarizeDispatchQueue } from "../domain/filters";
import { formatGrams } from "../domain/formatting";
import {
  BLOCKED_DISPATCH_STATUSES,
  type DispatchQueueRow,
  type DispatchQueueFilters,
  type Kitchen,
  type Priority,
  type RequestStatus,
} from "../domain/types";
import { kitchenLabel, priorityClass, priorityLabel, statusClass, statusLabel } from "./labels";

function fulfillmentPercent(approved: number, dispatched: number) {
  if (approved <= 0) return 0;
  return Math.min(100, Math.round((dispatched / approved) * 100));
}

function DispatchRecordView({ row, kind }: { row: DispatchQueueRow; kind: "request" | "ledger" | "voucher" }) {
  const { t, dir, isRtl } = useFactoryTranslation();
  const locations = useLocationNames();
  const kitchen = row.destinationLocationId ? locations.resolve(row.destinationLocationId) : kitchenLabel(row.kitchen, t);
  const Icon = kind === "request" ? Eye : kind === "ledger" ? BookOpen : ReceiptText;
  const title = kind === "request"
    ? t("kitchenDispatch.viewRequest")
    : kind === "ledger"
      ? t("kitchenDispatch.viewDeliveryledger")
      : t("kitchenDispatch.viewTransfervoucher");

  return (
    <ViewDetailsPopover
      trigger={<TableActionButton label={title}><Icon className="size-3" /></TableActionButton>}
      title={title}
      description={row.requestId}
      closeLabel={t("Close details", "إغلاق التفاصيل")}
      side={isRtl ? "left" : "right"}
      align="start"
      dir={dir}
    >
      {kind === "request" ? (
        <DetailsPopoverGrid>
          <DetailsPopoverItem label={t("kitchenDispatch.requestId")} value={row.requestId} />
          <DetailsPopoverItem label={t("kitchenDispatch.kitchen")} value={kitchen} />
          <DetailsPopoverItem label={t("kitchenDispatch.requester")} value={row.requester} />
          <DetailsPopoverItem label={t("kitchenDispatch.approvedBy")} value={row.approvedBy ?? t("Not available", "غير متاح")} />
          <DetailsPopoverItem label={t("kitchenDispatch.requestStatus")} value={statusLabel(row.status, t)} />
          <DetailsPopoverItem label={t("kitchenDispatch.priority")} value={priorityLabel(row.priority, t)} />
          <DetailsPopoverItem label={t("kitchenDispatch.approvedQuantityInGrams")} value={formatGrams(row.approvedQuantityGrams)} />
          <DetailsPopoverItem label={t("kitchenDispatch.alreadyDispatchedQuantity")} value={formatGrams(row.dispatchedQuantityGrams)} />
          <DetailsPopoverItem label={t("kitchenDispatch.classification")} value={row.classification} />
          <DetailsPopoverItem label={t("kitchenDispatch.lastUpdateTime")} value={row.lastUpdateTime} />
          <DetailsPopoverItem wide label={t("kitchenDispatch.earliestExpiryFefoBatchHint")} value={`${row.fefoBatchHint} · ${row.earliestExpiry}`} />
        </DetailsPopoverGrid>
      ) : kind === "ledger" ? (
        <DetailsPopoverGrid>
          <DetailsPopoverItem label={t("kitchenDispatch.requestId")} value={row.requestId} />
          <DetailsPopoverItem label={t("Delivery ledger", "سجل التسليم")} value={row.deliveryLedgerId} />
          <DetailsPopoverItem label={t("kitchenDispatch.kitchen")} value={kitchen} />
          <DetailsPopoverItem label={t("kitchenDispatch.requestStatus")} value={statusLabel(row.status, t)} />
          <DetailsPopoverItem label={t("kitchenDispatch.approvedQuantityInGrams")} value={formatGrams(row.approvedQuantityGrams)} />
          <DetailsPopoverItem label={t("kitchenDispatch.dispatchedQuantityInGrams")} value={formatGrams(row.dispatchedQuantityGrams)} />
          <DetailsPopoverItem label={t("kitchenDispatch.remainingBalance")} value={formatGrams(Math.max(0, row.approvedQuantityGrams - row.dispatchedQuantityGrams))} />
          <DetailsPopoverItem label={t("kitchenDispatch.lastUpdateTime")} value={row.lastUpdateTime} />
        </DetailsPopoverGrid>
      ) : (
        <DetailsPopoverGrid>
          <DetailsPopoverItem label={t("kitchenDispatch.requestId")} value={row.requestId} />
          <DetailsPopoverItem label={t("kitchenDispatch.dispatchVoucherId")} value={row.transferVoucherId} />
          <DetailsPopoverItem label={t("kitchenDispatch.kitchen")} value={kitchen} />
          <DetailsPopoverItem label={t("kitchenDispatch.requestStatus")} value={statusLabel(row.status, t)} />
          <DetailsPopoverItem label={t("kitchenDispatch.dispatchedAt")} value={row.dispatchedAt ?? t("Not available", "غير متاح")} />
          <DetailsPopoverItem label={t("kitchenDispatch.dispatchedQuantityInGrams")} value={formatGrams(row.dispatchedQuantityGrams)} />
        </DetailsPopoverGrid>
      )}
    </ViewDetailsPopover>
  );
}

export function DispatchQueuePage() {
  const { t } = useFactoryTranslation();
  const locations = useLocationNames();
  const queue = useDispatchQueue();
  const [tab, setTab] = React.useState("approved");

  const [filters, setFilters] = React.useState<DispatchQueueFilters>({
    kitchen: "all",
    status: "all",
    priority: "all",
    sku: "",
    partialOnly: false,
    over48Only: false,
  });

  const filteredRows = React.useMemo(() => filterDispatchQueue(queue.rows, filters), [queue.rows, filters]);
  const filteredDispatchedRows = React.useMemo(
    () => filterDispatchQueue(queue.dispatchedRows, filters, { includeCompleted: true }),
    [queue.dispatchedRows, filters],
  );
  const summary = React.useMemo(() => summarizeDispatchQueue(filteredRows), [filteredRows]);
  const kitchenOptions = React.useMemo(() => {
    const rows = [...queue.rows, ...queue.dispatchedRows];
    const byKey = new Map<string, string>();
    for (const row of rows) {
      byKey.set(row.kitchen, row.destinationLocationId ? locations.resolve(row.destinationLocationId) : t("kitchenDispatch.mainKitchen"));
    }
    return Array.from(byKey, ([value, label]) => ({ value, label }));
  }, [locations, queue.dispatchedRows, queue.rows, t]);

  function patchFilter<K extends keyof DispatchQueueFilters>(key: K, value: DispatchQueueFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "inventory_manager"] }}>
    <PageContainer>
      <PageHeader
        icon={Send}
        iconTone="info"
        title={t("kitchenDispatch.kitchenDispatchQueue")}
        description={t("kitchenDispatch.approvedOrPartiallyFulfilledKitchenRequests")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5" />
              {t("kitchenDispatch.backToGoodsReceiving")}
            </a>
          </Button>
        }
      />

      <StatusBanner
        tone="warning"
        icon={AlertTriangle}
        title={t("kitchenDispatch.dispatchGuardrail")}
        description={t("kitchenDispatch.dispatchIsDisabledForCancelledFulfilled")}
      />

      <MiniKpiGrid>
        <MiniKpi label={t("kitchenDispatch.queuedRequests")} value={summary.total} />
        <MiniKpi label={t("kitchenDispatch.partiallyFulfilled")} value={summary.partialCount} tone="warning" />
        <MiniKpi label={t("kitchenDispatch.over48h")} value={summary.overdueCount} tone="danger" />
        <MiniKpi label={t("kitchenDispatch.remainingBalance")} value={formatGrams(summary.totalRemaining)} />
      </MiniKpiGrid>

      <SectionCard
        icon={Filter}
        title={t("kitchenDispatch.filters")}
        description={t("kitchenDispatch.filterByKitchenStatusSkuPriority")}
        contentClassName="space-y-3"
      >
        <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <FilterField label={t("kitchenDispatch.kitchen")} width="auto">
            <Select value={filters.kitchen} onValueChange={(value) => patchFilter("kitchen", value as Kitchen | "all")}>
              <SelectTrigger className="w-full" aria-label={t("kitchenDispatch.kitchenFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("kitchenDispatch.allKitchens")}</SelectItem>
                {kitchenOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label={t("kitchenDispatch.status")} width="auto">
            <Select value={filters.status} onValueChange={(value) => patchFilter("status", value as RequestStatus | "all")}>
              <SelectTrigger className="w-full" aria-label={t("kitchenDispatch.statusFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("kitchenDispatch.allStatuses")}</SelectItem>
                <SelectItem value="APPROVED">{t("kitchenDispatch.approved")}</SelectItem>
                <SelectItem value="PARTIALLY_FULFILLED">{t("kitchenDispatch.partiallyFulfilled_2")}</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label={t("kitchenDispatch.sku")} width="auto">
            <SearchInput
              value={filters.sku}
              onChange={(event) => patchFilter("sku", event.target.value)}
              placeholder={t("kitchenDispatch.searchSku")}
              ariaLabel={t("kitchenDispatch.skuSearch")}
            />
          </FilterField>

          <FilterField label={t("kitchenDispatch.priority")} width="auto">
            <Select value={filters.priority} onValueChange={(value) => patchFilter("priority", value as Priority | "all")}>
              <SelectTrigger className="w-full" aria-label={t("kitchenDispatch.priorityFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("kitchenDispatch.allPriorities")}</SelectItem>
                <SelectItem value="Critical">{t("kitchenDispatch.critical")}</SelectItem>
                <SelectItem value="High">{t("kitchenDispatch.high")}</SelectItem>
                <SelectItem value="Normal">{t("kitchenDispatch.normal")}</SelectItem>
                <SelectItem value="Low">{t("kitchenDispatch.low")}</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </div>

        <Separator />

        <div className="flex flex-wrap items-center gap-4">
          <TogglePill
            label={t("kitchenDispatch.partialOnly")}
            checked={filters.partialOnly}
            onCheckedChange={(checked) => patchFilter("partialOnly", checked)}
          />
          <TogglePill
            label={t("kitchenDispatch.over48hOnly")}
            checked={filters.over48Only}
            onCheckedChange={(checked) => patchFilter("over48Only", checked)}
          />
        </div>
      </SectionCard>

      <Tabs value={tab} onValueChange={setTab} className="min-w-0">
        <TabsList>
          <TabsTrigger value="approved">{t("kitchenDispatch.readyToDispatch")} ({filteredRows.length})</TabsTrigger>
          <TabsTrigger value="dispatched">{t("kitchenDispatch.awaitingKitchenConfirmation")} ({filteredDispatchedRows.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="approved" className="mt-4">
      <SectionCard
        icon={Truck}
        title={t("kitchenDispatch.approvedDispatchRequests")}
        description={t("kitchenDispatch.remainingBalanceAndFefoPickGuidance")}
        contentPadding="bare"
      >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-28 ps-4">{t("kitchenDispatch.requestId")}</TableHead>
                  <TableHead className="min-w-36">{t("kitchenDispatch.kitchen")}</TableHead>
                  <TableHead className="min-w-36">{t("kitchenDispatch.requester")}</TableHead>
                  <TableHead className="min-w-36">{t("kitchenDispatch.approvedBy")}</TableHead>
                  <TableHead className="min-w-40">{t("kitchenDispatch.approvedAt")}</TableHead>
                  <TableHead className="min-w-44">{t("kitchenDispatch.requestStatus")}</TableHead>
                  <TableHead className="min-w-40">{t("kitchenDispatch.approvedQuantityInGrams")}</TableHead>
                  <TableHead className="min-w-40">{t("kitchenDispatch.alreadyDispatchedQuantity")}</TableHead>
                  <TableHead className="min-w-40">{t("kitchenDispatch.remainingBalance")}</TableHead>
                  <TableHead className="min-w-36">{t("kitchenDispatch.classification")}</TableHead>
                  <TableHead className="min-w-56">{t("kitchenDispatch.earliestExpiryFefoBatchHint")}</TableHead>
                  <TableHead className="min-w-32">{t("kitchenDispatch.slaWaitingTime")}</TableHead>
                  <TableHead className="min-w-28">{t("kitchenDispatch.priority")}</TableHead>
                  <TableHead className="min-w-32">{t("kitchenDispatch.lastUpdateTime")}</TableHead>
                  <StickyActionsHead minWidth="18rem">{t("kitchenDispatch.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.status === "loading" ? (
                  <TableStateRow colSpan={15} state="loading">{t("common.loadingRows")}</TableStateRow>
                ) : null}
                {queue.status === "error" ? (
                  <TableStateRow colSpan={15} state="error">{queue.error}</TableStateRow>
                ) : null}
                {queue.status === "ready" && filteredRows.length === 0 ? (
                  <TableStateRow colSpan={15}>{t("kitchenDispatch.noRequestsMatchTheCurrentFilters")}</TableStateRow>
                ) : null}
                {queue.status === "ready" ? filteredRows.map((row) => {
                  const remaining = row.approvedQuantityGrams - row.dispatchedQuantityGrams;
                  const isPartial = row.status === "PARTIALLY_FULFILLED";
                  const isOverdue = row.waitingHours > 48;
                  const canDispatch = !BLOCKED_DISPATCH_STATUSES.includes(row.status) && remaining > 0;

                  return (
                    <TableRow
                      key={row.requestId}
                      className={cn(
                        isPartial && "bg-warning/[0.04] hover:bg-warning/[0.07]",
                        isOverdue && "bg-danger/[0.04] hover:bg-danger/[0.07]",
                      )}
                    >
                      <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.requestId}</TableCell>
                      <TableCell>{row.destinationLocationId ? locations.resolve(row.destinationLocationId) : kitchenLabel(row.kitchen, t)}</TableCell>
                      <TableCell>{row.requester}</TableCell>
                      <TableCell>{row.approvedBy ?? "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.approvedAt ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", statusClass(row.status))}>
                          {statusLabel(row.status, t)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{formatGrams(row.approvedQuantityGrams)}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(row.dispatchedQuantityGrams)}</TableCell>
                      <TableCell>
                        <div className="min-w-36 space-y-1">
                          <span className="rounded-md bg-info/10 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-info-foreground dark:text-info-foreground">
                            {formatGrams(remaining)}
                          </span>
                          <Progress
                            aria-label={`${fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}% complete toward full delivery`}
                            value={fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}
                            className="h-1.5"
                          />
                          <p className="text-[11px] text-muted-foreground">
                            {fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}% complete
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="h-5 text-[10px]">
                          {row.classification}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-foreground">{row.sku}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">{row.fefoBatchHint}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-mono text-xs tabular-nums",
                            isOverdue ? "font-semibold text-danger-foreground dark:text-danger-foreground" : "text-muted-foreground",
                          )}
                        >
                          <Clock className="size-3" />
                          {row.waitingHours} h
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-xs font-semibold", priorityClass(row.priority))}>{priorityLabel(row.priority, t)}</span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.lastUpdateTime}</TableCell>
                      <StickyActionsCell>
                        <DispatchRecordView row={row} kind="request" />
                        <TableActionButton label={t("kitchenDispatch.recordDispatch")} variant="default" disabled={!canDispatch} asChild={canDispatch}>
                          {canDispatch ? (
                            <Link href={`/dashboard/inventory/kitchen-dispatch-queue/record-dispatch?requestId=${encodeURIComponent(row.requestId)}`}>
                              <Truck className="size-3" />
                            </Link>
                          ) : (
                            <Truck className="size-3" />
                          )}
                        </TableActionButton>
                        <DispatchRecordView row={row} kind="ledger" />
                        <DispatchRecordView row={row} kind="voucher" />
                        <TableActionButton
                          variant="destructive"
                          disabled={!isOverdue}
                          label={t("kitchenDispatch.openExceptionIfOverdue")}
                        >
                          <FileWarning className="size-3" />
                        </TableActionButton>
                      </StickyActionsCell>
                    </TableRow>
                  );
                }) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
      </SectionCard>
        </TabsContent>

        <TabsContent value="dispatched" className="mt-4">
          <SectionCard
            icon={ReceiptText}
            title={t("kitchenDispatch.dispatchedAwaitingKitchenConfirmation")}
            description={t("kitchenDispatch.dispatchedRequestsAreReadOnlyForInventory")}
            contentPadding="bare"
          >
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-28 ps-4">{t("kitchenDispatch.requestId")}</TableHead>
                      <TableHead className="min-w-36">{t("kitchenDispatch.kitchen")}</TableHead>
                      <TableHead className="min-w-36">{t("kitchenDispatch.requester")}</TableHead>
                      <TableHead className="min-w-36">{t("kitchenDispatch.approvedBy")}</TableHead>
                      <TableHead className="min-w-40">{t("kitchenDispatch.dispatchedAt")}</TableHead>
                      <TableHead className="min-w-40">{t("kitchenDispatch.dispatchedQuantityInGrams")}</TableHead>
                      <TableHead className="min-w-36">{t("kitchenDispatch.dispatchVoucherId")}</TableHead>
                      <TableHead className="min-w-44">{t("kitchenDispatch.requestStatus")}</TableHead>
                      <StickyActionsHead minWidth="8rem">{t("kitchenDispatch.actions")}</StickyActionsHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {queue.status === "loading" ? (
                      <TableStateRow colSpan={9} state="loading">{t("common.loadingRows")}</TableStateRow>
                    ) : null}
                    {queue.status === "error" ? (
                      <TableStateRow colSpan={9} state="error">{queue.error}</TableStateRow>
                    ) : null}
                    {queue.status === "ready" && filteredDispatchedRows.length === 0 ? (
                      <TableStateRow colSpan={9}>{t("kitchenDispatch.noDispatchedRequestsMatchTheCurrentFilters")}</TableStateRow>
                    ) : null}
                    {queue.status === "ready" ? filteredDispatchedRows.map((row) => (
                      <TableRow key={row.requestId}>
                        <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.requestId}</TableCell>
                        <TableCell>{row.destinationLocationId ? locations.resolve(row.destinationLocationId) : kitchenLabel(row.kitchen, t)}</TableCell>
                        <TableCell>{row.requester}</TableCell>
                        <TableCell>{row.approvedBy ?? "—"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{row.dispatchedAt ?? "—"}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(row.dispatchedQuantityGrams)}</TableCell>
                        <TableCell className="font-mono text-xs">{row.transferVoucherId}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("h-5 text-[10px]", statusClass(row.status))}>
                            {statusLabel(row.status, t)}
                          </Badge>
                        </TableCell>
                        <StickyActionsCell>
                          <DispatchRecordView row={row} kind="request" />
                        </StickyActionsCell>
                      </TableRow>
                    )) : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </PageContainer>
    </ProtectedRoute>
  );
}
