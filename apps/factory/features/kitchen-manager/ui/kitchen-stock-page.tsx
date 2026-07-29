"use client";

import { useEffect, useState } from "react";
import { Boxes, FileSpreadsheet, Utensils } from "lucide-react";
import type { CurrentStockResponse, LocationResponse } from "@maharaja/api/factory";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  CardHeaderFilters,
  notify,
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
} from "@maharaja/ui";
import {
  DataTableScroll,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableEmptyRow,
} from "@/components";
import { downloadBlob, formatGrams, toneBadge, useFactoryTranslation } from "@/lib";
import { inventoryApi, locationsApi, reportExportApi } from "@/lib/api";

type PageState =
  | { status: "loading"; rows: CurrentStockResponse[]; locations: LocationResponse[] }
  | { status: "ready"; rows: CurrentStockResponse[]; locations: LocationResponse[] }
  | { status: "error"; rows: CurrentStockResponse[]; locations: LocationResponse[]; error: string };

type KitchenStockLevel = "in_stock" | "low_stock" | "out_of_stock" | "expiring_soon";
type KitchenStockStatusFilter = "all" | KitchenStockLevel;

const LOW_STOCK_THRESHOLD_G = 1000;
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
export function getKitchenStockLevel(row: Pick<CurrentStockResponse, "quantityG" | "earliestExpiry">): KitchenStockLevel {
  if (row.quantityG <= 0) return "out_of_stock";
  if (isExpiringSoon(row.earliestExpiry)) return "expiring_soon";
  if (row.quantityG < LOW_STOCK_THRESHOLD_G) return "low_stock";
  return "in_stock";
}

export function KitchenStockPage() {
  const { language, t } = useFactoryTranslation();
  const { user } = useSession();
  const myKitchenLocationId = user?.role === "kitchen_manager" ? user.kitchenLocationId ?? null : null;
  const [state, setState] = useState<PageState>({ status: "loading", rows: [], locations: [] });
  const [locationFilter, setLocationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<KitchenStockStatusFilter>("all");
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadStock() {
      try {
        const allLocations = await locationsApi.list({ type: "Kitchen", isActive: true });
        // Kitchen Manager is scoped 1:1 to a kitchen; the current-stock endpoint already
        // silently confines results to that kitchen regardless of locationId requested, so
        // querying every kitchen location here would just return the same rows N times.
        const locations = myKitchenLocationId
          ? allLocations.filter((loc) => loc.id === myKitchenLocationId)
          : allLocations;
        const stockResults = await Promise.all(
          locations.map((loc) => inventoryApi.currentStock({ locationId: loc.id }))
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
  }, [myKitchenLocationId]);

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="data-table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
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
  const activeLocationFilter = myKitchenLocationId ?? locationFilter;
  const filtered = state.rows.filter((row) => {
    const matchesLocation = activeLocationFilter === "all" || row.locationId === activeLocationFilter;
    const matchesStatus = statusFilter === "all" || getKitchenStockLevel(row) === statusFilter;
    return matchesLocation && matchesStatus;
  });

  const lowStockCount = state.rows.filter((r) => r.quantityG < LOW_STOCK_THRESHOLD_G).length;
  const stockStatusLabel = (status: KitchenStockLevel) => t(`kitchenStock.${status}`);

  async function exportExcel() {
    setIsExporting(true);
    try {
      const blob = await reportExportApi.xlsx({
        titleEn: "Kitchen Stock",
        titleAr: "مخزون المطبخ",
        columns: [
          { key: "sku", labelEn: "SKU", labelAr: "رمز الصنف" },
          { key: "item", labelEn: "Item", labelAr: "الصنف" },
          { key: "location", labelEn: "Kitchen", labelAr: "المطبخ" },
          { key: "quantityG", labelEn: "Quantity (g)", labelAr: "الكمية (جم)" },
          { key: "status", labelEn: "Status", labelAr: "الحالة" },
        ],
        rows: filtered.map((row) => [
          row.skuCode,
          language === "ar" ? row.skuNameAr : row.skuNameEn,
          locationNames.get(row.locationId) ?? row.locationCode,
          String(row.quantityG),
          stockStatusLabel(getKitchenStockLevel(row)),
        ]),
      });
      downloadBlob(blob, "kitchen-stock.xlsx");
    } catch {
      notify.error(t("kitchenStock.exportExcelFailed"));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer>
        <PageHeader
          icon={Utensils}
          iconTone="info"
          title={t("kitchenStock.title")}
          description={t("kitchenStock.description")}
        />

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
          headerActions={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button size="sm" onClick={() => void exportExcel()} disabled={isExporting || filtered.length === 0}>
                <FileSpreadsheet aria-hidden="true" />
                {t("kitchenStock.exportExcel")}
              </Button>
              <CardHeaderFilters aria-label={t("kitchenStock.filters")}>
                <Select value={activeLocationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger
                    className="bg-background"
                    aria-label={t("kitchenStock.filterLocation")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {!myKitchenLocationId ? (
                      <SelectItem value="all">{t("kitchenStock.allLocations")}</SelectItem>
                    ) : null}
                    {state.locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {locationNames.get(location.id) ?? location.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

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
              </CardHeaderFilters>
            </div>
          }
          contentPadding="bare"
        >
          <p className="sr-only" role="status" aria-live="polite">
            {t("kitchenStock.resultsCount", { count: filtered.length })}
          </p>
          <DataTableScroll className="border-t border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenStock.skuCode")}</TableHead>
                  <TableHead>{t("kitchenStock.skuName")}</TableHead>
                  <TableHead>{t("kitchenStock.location")}</TableHead>
                  <TableHead>{t("kitchenStock.quantity")}</TableHead>
                  <TableHead>{t("kitchenStock.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => {
                  const stockStatus = getKitchenStockLevel(row);
                  return (
                    <TableRow key={`${row.skuId}-${row.locationId}`} data-stock-status={stockStatus}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.skuCode}</TableCell>
                      <TableCell>{row.skuNameEn}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {locationNames.get(row.locationId) ?? row.locationCode}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{formatGrams(row.quantityG)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={toneBadge[STOCK_STATUS_TONE[stockStatus]]}
                        >
                          {stockStatusLabel(stockStatus)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 ? (
                  <TableEmptyRow
                    colSpan={5}
                    message={t("kitchenStock.empty")}
                  />
                ) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
