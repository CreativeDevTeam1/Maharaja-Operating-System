"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  Eye,
  FileWarning,
  PackageSearch,
  ReceiptText,
  Send,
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
  ViewDetailsDialog,
  Progress,
} from "@maharaja/ui";
import { ProtectedRoute } from "@maharaja/auth";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  FilterField,
  PageContainer,
  PageHeader,
  TableActionButton,
  TableActionCell,
  TableActionHead,
} from "@/components";
import { backendValueLabel, toneRowBg, useFactoryTranslation, useLocationNames } from "../../../lib";
import { useDispatchQueue } from "../application/use-dispatch-queue";
import { filterDispatchQueue } from "../domain/filters";
import { formatGrams } from "../domain/formatting";
import {
  BLOCKED_DISPATCH_STATUSES,
  type DispatchQueueRow,
  type DispatchQueueFilters,
  type Kitchen,
} from "../domain/types";
import { kitchenLabel, priorityClass, priorityLabel, statusClass, statusLabel } from "./labels";
import { DispatchMegaFilter, type DispatchAdvancedFilters } from "./dispatch-mega-filter";

function fulfillmentPercent(approved: number, dispatched: number) {
  if (approved <= 0) return 0;
  return Math.min(100, Math.round((dispatched / approved) * 100));
}

function DispatchRecordView({ row, kind }: { row: DispatchQueueRow; kind: "request" | "ledger" | "voucher" }) {
  const { t, dir } = useFactoryTranslation();
  const locations = useLocationNames();
  const kitchen = row.destinationLocationId ? locations.resolve(row.destinationLocationId) : kitchenLabel(row.kitchen, t);
  const Icon = kind === "request" ? Eye : kind === "ledger" ? BookOpen : ReceiptText;
  const title = kind === "request"
    ? t("kitchenDispatch.viewRequest")
    : kind === "ledger"
      ? t("kitchenDispatch.viewDeliveryledger")
      : t("kitchenDispatch.viewTransfervoucher");

  return (
    <ViewDetailsDialog
      trigger={<TableActionButton label={title}><Icon className="size-3" /></TableActionButton>}
      title={title}
      description={row.requestId}
      closeLabel={t("Close details", "إغلاق التفاصيل")}
      dir={dir}
    >
      {kind === "request" ? (
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("kitchenDispatch.requestId")} value={row.requestId} />
          <DetailsDialogItem label={t("kitchenDispatch.kitchen")} value={kitchen} />
          <DetailsDialogItem label={t("kitchenDispatch.requester")} value={row.requester} />
          <DetailsDialogItem label={t("kitchenDispatch.approvedBy")} value={row.approvedBy ?? t("Not available", "غير متاح")} />
          <DetailsDialogItem label={t("kitchenDispatch.requestStatus")} value={statusLabel(row.status, t)} />
          <DetailsDialogItem label={t("kitchenDispatch.priority")} value={priorityLabel(row.priority, t)} />
          <DetailsDialogItem label={t("kitchenDispatch.approvedQuantityInGrams")} value={formatGrams(row.approvedQuantityGrams)} />
          <DetailsDialogItem label={t("kitchenDispatch.alreadyDispatchedQuantity")} value={formatGrams(row.dispatchedQuantityGrams)} />
          <DetailsDialogItem label={t("kitchenDispatch.classification")} value={backendValueLabel(row.classification, t)} />
          <DetailsDialogItem label={t("kitchenDispatch.lastUpdateTime")} value={row.lastUpdateTime} />
          <DetailsDialogItem wide label={t("kitchenDispatch.earliestExpiryFefoBatchHint")} value={`${row.fefoBatchHint} · ${row.earliestExpiry}`} />
        </DetailsDialogGrid>
      ) : kind === "ledger" ? (
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("kitchenDispatch.requestId")} value={row.requestId} />
          <DetailsDialogItem label={t("Delivery ledger", "سجل التسليم")} value={row.deliveryLedgerId} />
          <DetailsDialogItem label={t("kitchenDispatch.kitchen")} value={kitchen} />
          <DetailsDialogItem label={t("kitchenDispatch.requestStatus")} value={statusLabel(row.status, t)} />
          <DetailsDialogItem label={t("kitchenDispatch.approvedQuantityInGrams")} value={formatGrams(row.approvedQuantityGrams)} />
          <DetailsDialogItem label={t("kitchenDispatch.dispatchedQuantityInGrams")} value={formatGrams(row.dispatchedQuantityGrams)} />
          <DetailsDialogItem label={t("kitchenDispatch.remainingBalance")} value={formatGrams(Math.max(0, row.approvedQuantityGrams - row.dispatchedQuantityGrams))} />
          <DetailsDialogItem label={t("kitchenDispatch.lastUpdateTime")} value={row.lastUpdateTime} />
        </DetailsDialogGrid>
      ) : (
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("kitchenDispatch.requestId")} value={row.requestId} />
          <DetailsDialogItem label={t("kitchenDispatch.dispatchVoucherId")} value={row.transferVoucherId} />
          <DetailsDialogItem label={t("kitchenDispatch.kitchen")} value={kitchen} />
          <DetailsDialogItem label={t("kitchenDispatch.requestStatus")} value={statusLabel(row.status, t)} />
          <DetailsDialogItem label={t("kitchenDispatch.dispatchedAt")} value={row.dispatchedAt ?? t("Not available", "غير متاح")} />
          <DetailsDialogItem label={t("kitchenDispatch.dispatchedQuantityInGrams")} value={formatGrams(row.dispatchedQuantityGrams)} />
        </DetailsDialogGrid>
      )}
    </ViewDetailsDialog>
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

  /**
   * Commits the mega filter's staged advanced dimensions. Kitchen stays under
   * the header control, so it is preserved here.
   */
  function applyAdvanced(next: DispatchAdvancedFilters) {
    setFilters((current) => ({ ...next, kitchen: current.kitchen }));
  }

  // One filter cluster, shared by both tab cards so the header never diverges.
  const queueFilters = (
    <CardHeaderFilters columns={2} aria-label={t("kitchenDispatch.filters")}>
      <FilterField label={t("kitchenDispatch.kitchen")} width="auto">
        <Select value={filters.kitchen} onValueChange={(value) => patchFilter("kitchen", value as Kitchen | "all")}>
          <SelectTrigger aria-label={t("kitchenDispatch.kitchenFilter")}>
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
      <DispatchMegaFilter filters={filters} onApply={applyAdvanced} />
    </CardHeaderFilters>
  );

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "inventory_manager"] }}>
    <PageContainer>
      <PageHeader
        icon={Send}
        iconTone="info"
        title={t("kitchenDispatch.kitchenDispatchQueue")}
        description={t("kitchenDispatch.approvedOrPartiallyFulfilledKitchenRequests")}
      />

      <Tabs value={tab} onValueChange={setTab} className="min-w-0">
        <TabsList>
          <TabsTrigger value="approved">{t("kitchenDispatch.readyToDispatch")} ({filteredRows.length})</TabsTrigger>
          <TabsTrigger value="dispatched">{t("kitchenDispatch.awaitingKitchenConfirmation")} ({filteredDispatchedRows.length})</TabsTrigger>
        </TabsList>

      <TabsContent value="approved" className="mt-4">
        <Card>
          <CardHeaderLayout
            leading={<Truck aria-hidden="true" className="size-4 text-muted-foreground" />}
            title={t("kitchenDispatch.approvedDispatchRequests")}
            description={t("kitchenDispatch.remainingBalanceAndFefoPickGuidance")}
            controlsLabel={t("kitchenDispatch.filters")}
            controls={queueFilters}
          />
          <CardContent className="p-0">
          <DataTableScroll divider>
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
                  <TableActionHead actionCount={5}>{t("kitchenDispatch.actions")}</TableActionHead>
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
                        isPartial && toneRowBg.warning,
                        isOverdue && toneRowBg.danger,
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
                            aria-label={t(
                              `${fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}% complete toward full delivery`,
                              `اكتمل ${fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}٪ من إجمالي التسليم`,
                            )}
                            value={fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}
                            className="h-1.5"
                          />
                          <p className="text-[11px] text-muted-foreground">
                            {t(
                              `${fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}% complete`,
                              `اكتمل ${fulfillmentPercent(row.approvedQuantityGrams, row.dispatchedQuantityGrams)}٪`,
                            )}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="h-5 text-[10px]">
                          {backendValueLabel(row.classification, t)}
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
                      <TableActionCell actionCount={5}>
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
                      </TableActionCell>
                    </TableRow>
                  );
                }) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="dispatched" className="mt-4">
        <Card>
          <CardHeaderLayout
            leading={<ReceiptText aria-hidden="true" className="size-4 text-muted-foreground" />}
            title={t("kitchenDispatch.dispatchedAwaitingKitchenConfirmation")}
            description={t("kitchenDispatch.dispatchedRequestsAreReadOnlyForInventory")}
            controlsLabel={t("kitchenDispatch.filters")}
            controls={queueFilters}
          />
          <CardContent className="p-0">
          <DataTableScroll divider>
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
                      <TableActionHead actionCount={1}>{t("kitchenDispatch.actions")}</TableActionHead>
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
                        <TableActionCell actionCount={1}>
                          <DispatchRecordView row={row} kind="request" />
                        </TableActionCell>
                      </TableRow>
                    )) : null}
                  </TableBody>
                </Table>
          </DataTableScroll>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
    </PageContainer>
    </ProtectedRoute>
  );
}
