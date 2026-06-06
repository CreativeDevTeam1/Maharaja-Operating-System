"use client";

import { useCallback, useEffect, useState } from "react";
import { Boxes, RefreshCw, Utensils } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Badge,
  Button,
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
  FilterBar,
  FilterField,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableEmptyRow,
} from "@/components";
import { formatGrams, toneBadge, useFactoryTranslation } from "@/lib";
import { factoryApiClient, locationsApi } from "@/lib/api";

type CurrentStockRow = {
  skuId: string;
  skuCode: string;
  skuNameEn: string;
  skuNameAr: string;
  locationId: string;
  locationNameEn: string;
  quantityOnHandG: number;
};

type PageState =
  | { status: "loading"; rows: CurrentStockRow[] }
  | { status: "ready"; rows: CurrentStockRow[] }
  | { status: "error"; rows: CurrentStockRow[]; error: string };

const LOW_STOCK_THRESHOLD_G = 1000;

export function KitchenStockPage() {
  const { t } = useFactoryTranslation();
  const [state, setState] = useState<PageState>({ status: "loading", rows: [] });
  const [locationFilter, setLocationFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const locations = await locationsApi.list({ type: "KITCHEN", isActive: true }).catch(() => []);
      const stockResults = await Promise.all(
        locations.map((loc) =>
          factoryApiClient
            .get<CurrentStockRow[]>(`/api/factory/inventory/current-stock?locationId=${loc.id}`)
            .then((rows) =>
              rows.map((row) => ({
                ...row,
                locationNameEn: loc.nameEn,
              }))
            )
            .catch(() => [] as CurrentStockRow[])
        )
      );
      setState({ status: "ready", rows: stockResults.flat() });
    } catch (cause) {
      setState({
        status: "error",
        rows: [],
        error: cause instanceof Error ? cause.message : "Failed to load kitchen stock.",
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageError
          title={t("kitchenStock.loadFailed", "Failed to load kitchen stock")}
          message={state.error}
        />
      </ProtectedRoute>
    );
  }

  const locationIds = Array.from(new Set(state.rows.map((r) => r.locationId)));
  const locationNames = new Map(state.rows.map((r) => [r.locationId, r.locationNameEn]));
  const filtered =
    locationFilter === "all"
      ? state.rows
      : state.rows.filter((r) => r.locationId === locationFilter);

  const totalSkus = state.rows.length;
  const lowStockCount = state.rows.filter((r) => r.quantityOnHandG < LOW_STOCK_THRESHOLD_G).length;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer>
        <PageHeader
          icon={Utensils}
          iconTone="info"
          title={t("kitchenStock.title", "Kitchen Stock")}
          description={t(
            "kitchenStock.description",
            "Current ingredients and produced goods held in kitchen storage."
          )}
          actions={
            <Button
              size="sm"
              variant="outline"
              disabled={refreshing}
              onClick={() => void load()}
              aria-label={t("kitchenStock.refresh", "Refresh kitchen stock")}
            >
              <RefreshCw className="size-3.5" />
              {t("kitchenStock.refresh", "Refresh")}
            </Button>
          }
        />

        {lowStockCount > 0 ? (
          <StatusBanner
            tone="warning"
            title={t(
              "kitchenStock.lowStockWarning",
              `${lowStockCount} SKU(s) below 1,000 g in kitchen storage`
            )}
            description={t(
              "kitchenStock.lowStockHint",
              "Submit a kitchen request to replenish from the main warehouse."
            )}
          />
        ) : null}

        <MiniKpiGrid>
          <MiniKpi
            icon={Boxes}
            label={t("kitchenStock.totalSkus", "SKUs in kitchen")}
            value={String(totalSkus)}
            tone="default"
          />
          <MiniKpi
            icon={Utensils}
            label={t("kitchenStock.lowStock", "Low stock")}
            value={String(lowStockCount)}
            tone={lowStockCount > 0 ? "warning" : "success"}
          />
        </MiniKpiGrid>

        <SectionCard
          icon={Boxes}
          title={t("kitchenStock.currentStock", "Current Kitchen Stock")}
          description={t(
            "kitchenStock.currentStockDesc",
            "All stock currently held in Main Kitchen and Spices Kitchen locations."
          )}
          contentPadding="bare"
        >
          <FilterBar
            primary={
              <FilterField label={t("kitchenStock.filterLocation", "Kitchen")} size="md">
                <Select value={locationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger aria-label={t("kitchenStock.filterLocation", "Kitchen")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("kitchenStock.allLocations", "All Kitchens")}</SelectItem>
                    {locationIds.map((id) => (
                      <SelectItem key={id} value={id}>
                        {locationNames.get(id) ?? id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
            }
          />

          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenStock.skuCode", "Code")}</TableHead>
                  <TableHead>{t("kitchenStock.skuName", "Name")}</TableHead>
                  <TableHead>{t("kitchenStock.location", "Kitchen")}</TableHead>
                  <TableHead>{t("kitchenStock.quantity", "Quantity")}</TableHead>
                  <TableHead>{t("kitchenStock.level", "Level")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => {
                  const isLow = row.quantityOnHandG < LOW_STOCK_THRESHOLD_G;
                  return (
                    <TableRow key={`${row.skuId}-${row.locationId}`}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.skuCode}</TableCell>
                      <TableCell>{row.skuNameEn}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{row.locationNameEn}</TableCell>
                      <TableCell className="font-mono text-sm">{formatGrams(row.quantityOnHandG)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={toneBadge[isLow ? "warning" : "success"]}
                        >
                          {isLow
                            ? t("kitchenStock.low", "Low")
                            : t("kitchenStock.ok", "OK")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 ? (
                  <TableEmptyRow
                    colSpan={5}
                    message={t("kitchenStock.empty", "No stock found in kitchen locations.")}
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
