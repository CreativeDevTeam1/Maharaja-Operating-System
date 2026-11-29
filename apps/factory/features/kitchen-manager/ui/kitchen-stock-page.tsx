"use client";

import { Fragment, useEffect, useState } from "react";
import { Boxes, Eye, Utensils } from "lucide-react";
import type { CurrentStockResponse, LocationResponse } from "@maharaja/api/factory";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Badge,
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ViewDetailsDialog,
} from "@maharaja/ui";
import {
  DataTableScroll,
  FilterBar,
  FilterField,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
} from "@/components";
import { formatMoney, formatQuantity, toneBadge, useFactoryTranslation } from "@/lib";
import { categoryOptions, EMPTY_STOCK_FILTER, matchesStockFilter, type StockFilter } from "@/features/stock/stock-filter";
import { StockFilterFields, StockReportActions } from "@/features/stock/stock-report";
import { inventoryApi, locationsApi } from "@/lib/api";
import { useStockBatches } from "@/features/inventory/application/use-stock-batches";
import { ProductionBatchCostDetails } from "@/features/inventory/ui/sections/production-batch-cost-details";

type PageState =
  | { status: "loading"; rows: CurrentStockResponse[]; locations: LocationResponse[] }
  | { status: "ready"; rows: CurrentStockResponse[]; locations: LocationResponse[] }
  | { status: "error"; rows: CurrentStockResponse[]; locations: LocationResponse[]; error: string };

type KitchenStockLevel = "in_stock" | "low_stock" | "out_of_stock" | "expiring_soon";
type KitchenStockStatusFilter = "all" | KitchenStockLevel;
type ClassificationTab = "raw" | "prepared" | "finished";
const CLASSIFICATION_PREPARED = "Prepared";
const CLASSIFICATION_FINISHED = "Finished";

/** Used only for gram and millilitre items that have no reorder level of their own. */
const DEFAULT_LOW_STOCK_THRESHOLD = 1000;
const EXPIRING_SOON_WINDOW_DAYS = 7;
const MILLISECONDS_PER_DAY = 86_400_000;
const STOCK_STATUS_TONE = {
  in_stock: "success",
  low_stock: "warning",
  out_of_stock: "danger",
  expiring_soon: "warning",
} as const satisfies Record<KitchenStockLevel, keyof typeof toneBadge>;

function utcDay(value: Date) {
  return Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate());
}

function isExpiringSoon(expiry: string | null | undefined, now = new Date()) {
  if (!expiry) return false;
  const expiryDate = new Date(expiry);
  if (Number.isNaN(expiryDate.getTime())) return false;

  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryDay = utcDay(expiryDate);
  return expiryDay >= today && expiryDay <= today + EXPIRING_SOON_WINDOW_DAYS * MILLISECONDS_PER_DAY;
}

/** Highest-priority current business status for a stock row. */
export function isKitchenLowStock(row: Pick<CurrentStockResponse, "quantityG" | "lowStockThresholdG" | "unitOfMeasure">): boolean {
  if (row.lowStockThresholdG != null) return row.quantityG <= row.lowStockThresholdG;
  return row.unitOfMeasure !== "pcs" && row.quantityG < DEFAULT_LOW_STOCK_THRESHOLD;
}

export function getKitchenStockLevel(
  row: Pick<CurrentStockResponse, "quantityG" | "earliestExpiry" | "lowStockThresholdG" | "unitOfMeasure">,
): KitchenStockLevel {
  if (row.quantityG <= 0) return "out_of_stock";
  if (isExpiringSoon(row.earliestExpiry)) return "expiring_soon";
  if (isKitchenLowStock(row)) return "low_stock";
  return "in_stock";
}

export function KitchenStockPage() {
  const { language, t, isRtl } = useFactoryTranslation();
  const [state, setState] = useState<PageState>({ status: "loading", rows: [], locations: [] });
  const [locationFilter, setLocationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<KitchenStockStatusFilter>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>(EMPTY_STOCK_FILTER);
  const [classificationTab, setClassificationTab] = useState<ClassificationTab>("raw");

  useEffect(() => {
    let active = true;

    async function loadStock() {
      try {
        // Every kitchen: one Kitchen Manager owns stock across all of them, and the
        // location filter below is what narrows the table to one.
        const locations = await locationsApi.list({ type: "Kitchen", isActive: true });
        const stockResults = await Promise.all(
          locations.map((loc) => inventoryApi.currentStock({ locationId: loc.id, includeEmpty: true }))
        );
        if (active) setState({ status: "ready", rows: stockResults.flat(), locations });
      } catch (cause) {
        if (!active) return;
        setState({
          status: "error",
          rows: [],
          locations: [],
          error: cause instanceof Error ? cause.message : "Failed to load kitchen stock.",
        });
      }
    }

    void loadStock();
    return () => {
      active = false;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["inventory.view"] }}>
        <PageLoading variant="data-table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["inventory.view"] }}>
        <PageError
          title={t("kitchenStock.loadFailed")}
          message={state.error}
        />
      </ProtectedRoute>
    );
  }

  const locationNames = new Map(
    state.locations.map((location) => [location.id, language === "ar" ? location.nameAr : location.nameEn]),
  );
  const filtered = state.rows.filter((row) => {
    const matchesLocation = locationFilter === "all" || row.locationId === locationFilter;
    const matchesStatus = statusFilter === "all" || getKitchenStockLevel(row) === statusFilter;
    const matchesClassification =
      classificationTab === "prepared"
        ? row.classification === CLASSIFICATION_PREPARED
        : classificationTab === "finished"
          ? row.classification === CLASSIFICATION_FINISHED
          : row.classification !== CLASSIFICATION_PREPARED && row.classification !== CLASSIFICATION_FINISHED;
    const matchesFilter = matchesStockFilter(
      { quantity: row.quantityG, categoryCode: row.categoryCode, isLow: isKitchenLowStock(row) },
      stockFilter,
    );
    return matchesLocation && matchesStatus && matchesClassification && matchesFilter;
  });
  const categories = categoryOptions(state.rows);
  const reportRows = filtered.map((row) => ({
    code: row.skuCode,
    name: language === "ar" ? row.skuNameAr : row.skuNameEn,
    categoryCode: row.categoryCode,
    categoryName: row.categoryName,
    unit: row.unitOfMeasure ?? "g",
    quantity: row.quantityG,
    value: row.stockValue,
    location: locationNames.get(row.locationId) ?? row.locationCode,
  }));

  const lowStockCount = state.rows.filter(isKitchenLowStock).length;
  const stockStatusLabel = (status: KitchenStockLevel) => t(`kitchenStock.${status}`);

  return (
    <ProtectedRoute check={{ allOf: ["inventory.view"] }}>
      <PageContainer>
        <PageHeader
          icon={Utensils}
          iconTone="info"
          title={t("kitchenStock.title")}
          description={t("kitchenStock.description")}
          actions={<div className="flex flex-wrap gap-2"><StockReportActions rows={reportRows} groupLabel={t("kitchenStock.title")} /></div>}
        />

        <Tabs
          className="space-y-4 sm:space-y-5"
          value={classificationTab}
          onValueChange={(value) => setClassificationTab(value as ClassificationTab)}
        >
          {/* Nudged down to sit closer to the card it controls. `relative` rather than a
              margin so only the tab list shifts — the card below stays where it is. */}
          <TabsList className="relative top-[10px]">
            <TabsTrigger value="raw">{t("inventory.rawMaterials")}</TabsTrigger>
            <TabsTrigger value="prepared">{t("inventory.preparedIngredients")}</TabsTrigger>
            <TabsTrigger value="finished">{t("inventory.finishedProducts")}</TabsTrigger>
          </TabsList>

          {lowStockCount > 0 ? (
            <StatusBanner
              tone="warning"
              title={t("kitchenStock.lowStockWarning")}
              description={t("kitchenStock.lowStockHint")}
            />
          ) : null}

          <SectionCard
            icon={Boxes}
            title={t("kitchenStock.currentStock")}
            description={t("kitchenStock.currentStockDesc")}
            contentPadding="bare"
          >
            <FilterBar
              divider
              primary={(
                <>
                  <FilterField label={t("kitchenStock.filterLocation")} width="md">
                    <Select value={locationFilter} onValueChange={setLocationFilter}>
                      <SelectTrigger
                        className="bg-background"
                        aria-label={t("kitchenStock.filterLocation")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("kitchenStock.allLocations")}</SelectItem>
                        {state.locations.map((location) => (
                          <SelectItem key={location.id} value={location.id}>
                            {locationNames.get(location.id) ?? location.code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FilterField>
                  <FilterField label={t("kitchenStock.statusFilter")} width="md">
                    <Select
                      value={statusFilter}
                      onValueChange={(value) => setStatusFilter(value as KitchenStockStatusFilter)}
                    >
                      <SelectTrigger
                        className="bg-background"
                        aria-label={t("kitchenStock.statusFilter")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("kitchenStock.allStatuses")}</SelectItem>
                        <SelectItem value="in_stock">{t("kitchenStock.in_stock")}</SelectItem>
                        <SelectItem value="low_stock">{t("kitchenStock.low_stock")}</SelectItem>
                        <SelectItem value="out_of_stock">{t("kitchenStock.out_of_stock")}</SelectItem>
                        <SelectItem value="expiring_soon">{t("kitchenStock.expiring_soon")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </FilterField>
                  <StockFilterFields filter={stockFilter} onChange={setStockFilter} categories={categories} />
                </>
              )}
            />
            <p className="sr-only" role="status" aria-live="polite">
              {t("kitchenStock.resultsCount", { count: filtered.length })}
            </p>
            <TabsContent value={classificationTab}>
              <DataTableScroll className="border-t border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="ps-4">{t("kitchenStock.skuCode")}</TableHead>
                      <TableHead>{t("kitchenStock.skuName")}</TableHead>
                      <TableHead>{t("kitchenStock.location")}</TableHead>
                      <TableHead>{t("kitchenStock.quantity")}</TableHead>
                      <TableHead>{t("kitchenStock.status")}</TableHead>
                      <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((row) => (
                      <KitchenStockRow
                        key={`${row.skuId}-${row.locationId}`}
                        row={row}
                        locationLabel={locationNames.get(row.locationId) ?? row.locationCode}
                        stockStatus={getKitchenStockLevel(row)}
                        stockStatusLabel={stockStatusLabel}
                        showCostBreakdown={classificationTab === "finished"}
                        t={t}
                        isRtl={isRtl}
                      />
                    ))}
                    {filtered.length === 0 ? (
                      <TableEmptyRow
                        colSpan={6}
                        message={t("kitchenStock.empty")}
                      />
                    ) : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </TabsContent>
          </SectionCard>
        </Tabs>
      </PageContainer>
    </ProtectedRoute>
  );
}

function KitchenStockRow({
  row,
  locationLabel,
  stockStatus,
  stockStatusLabel,
  showCostBreakdown,
  t,
  isRtl,
}: {
  row: CurrentStockResponse;
  locationLabel: string;
  stockStatus: KitchenStockLevel;
  stockStatusLabel: (status: KitchenStockLevel) => string;
  showCostBreakdown: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
  isRtl: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);
  const batchesState = useStockBatches(
    showCostBreakdown && open ? row.skuId : undefined,
    showCostBreakdown && open ? row.locationId : undefined,
  );

  return (
    <TableRow data-stock-status={stockStatus}>
      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.skuCode}</TableCell>
      <TableCell>{row.skuNameEn}</TableCell>
      <TableCell className="text-sm text-muted-foreground">{locationLabel}</TableCell>
      <TableCell className="font-mono text-sm"><span dir="ltr">{formatQuantity(row.quantityG, row.unitOfMeasure ?? "g", isRtl ? "ar" : "en")}</span></TableCell>
      <TableCell>
        <Badge variant="outline" className={toneBadge[STOCK_STATUS_TONE[stockStatus]]}>
          {stockStatusLabel(stockStatus)}
        </Badge>
      </TableCell>
      <TableActionCell actionCount={1}>
        <ViewDetailsDialog
          open={open}
          onOpenChange={setOpen}
          trigger={(
            <TableActionButton label={t("inventory.viewStockDetails")}>
              <Eye aria-hidden="true" />
            </TableActionButton>
          )}
          title={t("inventory.viewStockDetails")}
          description={`${row.skuCode} · ${locationLabel}`}
          closeLabel={t("inventory.closeStockDetails")}
          dir={isRtl ? "rtl" : "ltr"}
        >
          <DetailsDialogGrid>
            <DetailsDialogItem label={t("inventory.sku")} value={<bdi>{row.skuCode}</bdi>} valueClassName="font-mono text-xs" />
            <DetailsDialogItem label={t("inventory.item")} value={row.skuNameEn} />
            <DetailsDialogItem label={t("inventory.location")} value={<bdi>{locationLabel}</bdi>} valueClassName="font-mono text-xs" />
            <DetailsDialogItem label={t("inventory.quantity")} value={<bdi>{formatQuantity(row.quantityG, row.unitOfMeasure ?? "g", isRtl ? "ar" : "en")}</bdi>} valueClassName="font-mono tabular-nums" />
            <DetailsDialogItem label={t("inventory.wacPerGram")} value={<bdi>{formatMoney(row.currentWacPerG, "EGP", 4)}</bdi>} valueClassName="font-mono tabular-nums" />
            <DetailsDialogItem label={t("inventory.stockValue")} value={<bdi>{formatMoney(row.stockValue)}</bdi>} valueClassName="font-mono tabular-nums" />
          </DetailsDialogGrid>

          {showCostBreakdown ? (
            <DetailsDialogSection title={t("inventory.costBreakdown")} description={t("inventory.costBreakdownDescription")}>
              {batchesState.status === "loading" ? (
                <p className="text-xs text-muted-foreground">{t("inventory.costBreakdownLoading")}</p>
              ) : null}
              {batchesState.status === "error" ? (
                <p className="text-xs text-danger-foreground">{batchesState.error}</p>
              ) : null}
              {batchesState.status === "ready" && batchesState.batches.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("inventory.costBreakdownEmpty")}</p>
              ) : null}
              {batchesState.status === "ready" && batchesState.batches.length > 0 ? (
                // inline-table: dialog detail section, not a card table
                <Table layout="content">
                  <TableHeader>
                    <TableRow className="border-0 hover:bg-transparent">
                      <TableHead className="text-xs">{t("inventory.receivedAt")}</TableHead>
                      <TableHead className="text-end text-xs">{t("inventory.quantity")}</TableHead>
                      <TableHead className="text-end text-xs">{t("inventory.unitPricePerGram")}</TableHead>
                      <TableHead className="text-end text-xs">{t("inventory.remainingValue")}</TableHead>
                      <TableHead className="text-end text-xs">{t("inventory.action")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batchesState.batches.map((batch) => {
                      const isProductionBatch = batch.sourceDocumentType === "ProductionBatch";
                      const isExpanded = expandedBatchId === batch.id;
                      return (
                        <Fragment key={batch.id}>
                          <TableRow>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {new Date(batch.receivedAt).toLocaleDateString(isRtl ? "ar-EG" : "en-US", { timeZone: "Africa/Cairo" })}
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs tabular-nums">
                              <span dir="ltr">{formatQuantity(batch.remainingQtyG, row.unitOfMeasure ?? "g", isRtl ? "ar" : "en")}</span>
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs tabular-nums">
                              <span dir="ltr">{formatMoney(batch.unitPricePerG, "EGP", 4)}</span>
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs tabular-nums">
                              <span dir="ltr">{formatMoney(batch.remainingValue)}</span>
                            </TableCell>
                            <TableCell className="text-end">
                              {isProductionBatch ? (
                                <button
                                  type="button"
                                  className="text-xs font-medium text-primary underline underline-offset-2"
                                  onClick={() => setExpandedBatchId(isExpanded ? null : batch.id)}
                                >
                                  {isExpanded ? t("inventory.hideProductionDetails") : t("inventory.viewProductionDetails")}
                                </button>
                              ) : null}
                            </TableCell>
                          </TableRow>
                          {isExpanded ? (
                            <TableRow>
                              <TableCell colSpan={5} className="bg-muted/20">
                                <ProductionBatchCostDetails productionBatchId={batch.sourceDocumentId} t={t} />
                              </TableCell>
                            </TableRow>
                          ) : null}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : null}
            </DetailsDialogSection>
          ) : null}
        </ViewDetailsDialog>
      </TableActionCell>
    </TableRow>
  );
}
