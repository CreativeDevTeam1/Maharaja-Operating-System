"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Boxes, FileSpreadsheet, MapPin, PackageSearch, TrendingUp } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import type { PermissionCheck } from "@maharaja/auth";
import { Button, notify } from "@maharaja/ui";
import {
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  StatusBanner,
} from "@/components";
import { downloadBlob, formatNumber, useFactoryTranslation } from "@/lib";
import { reportExportApi } from "@/lib/api";
import { useInventoryWorkspace } from "../application/use-inventory-workspace";
import { type CurrentStockItem, type LanguageCode } from "../domain/types";
import { CurrentStockSection, filterCurrentStockRows } from "./sections/current-stock";

const inventoryDataAccess: PermissionCheck = { roles: ["general_manager", "inventory_manager", "kitchen_manager"] };
const ALL_LOCATIONS = "__all_locations__";

function totalQuantity(rows: CurrentStockItem[]) {
  return rows.reduce((total, row) => total + row.quantityG, 0);
}

function formatQuantityG(value: number) {
  if (!Number.isFinite(value)) return "0 g";
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} kg`;
  }
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} g`;
}

export function InventoryDataPage() {
  const { t, language } = useFactoryTranslation();
  const state = useInventoryWorkspace();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selectedLocationId, setSelectedLocationId] = React.useState(
    () => searchParams.get("location") ?? ALL_LOCATIONS,
  );
  const [stockSearch, setStockSearch] = React.useState(() => searchParams.get("q") ?? "");
  const [isExporting, setIsExporting] = React.useState(false);
  const lang: LanguageCode = language === "ar" ? "ar" : "en";

  const updateQuery = React.useCallback((patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value || value === ALL_LOCATIONS) next.delete(key);
      else next.set(key, value);
    }
    const href = next.size ? `${pathname}?${next.toString()}` : pathname;
    window.history.replaceState(window.history.state, "", href);
  }, [pathname, searchParams]);

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={inventoryDataAccess}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={inventoryDataAccess}>
        <PageError title={t("inventoryData.couldNotLoad")} message={state.error} />
      </ProtectedRoute>
    );
  }

  const { currentStock, alerts } = state.data;
  const exportRows = filterCurrentStockRows(currentStock, lang, selectedLocationId, stockSearch);
  const filteredStock = selectedLocationId === ALL_LOCATIONS
    ? currentStock
    : currentStock.filter((row) => row.locationId === selectedLocationId);
  const stockValue = filteredStock.reduce((total, row) => total + row.stockValue, 0);
  const skuCount = new Set(filteredStock.map((row) => row.skuId)).size;
  const locationCount = new Set(filteredStock.map((row) => row.locationId)).size;
  const hasRisk = alerts.lowStock.length > 0 || alerts.expiry.length > 0 || alerts.wacSpikes.length > 0;

  async function exportExcel() {
    setIsExporting(true);
    try {
      const blob = await reportExportApi.xlsx({
        titleEn: "Main Inventory",
        titleAr: "المخزون الرئيسي",
        columns: [
          { key: "sku", labelEn: "SKU", labelAr: "رمز الصنف" },
          { key: "item", labelEn: "Item", labelAr: "الصنف" },
          { key: "location", labelEn: "Location", labelAr: "الموقع" },
          { key: "quantityG", labelEn: "Quantity (g)", labelAr: "الكمية (جم)" },
          { key: "wacPerG", labelEn: "WAC per gram (EGP)", labelAr: "متوسط التكلفة للجرام (ج.م)" },
          { key: "stockValue", labelEn: "Stock value (EGP)", labelAr: "قيمة المخزون (ج.م)" },
        ],
        rows: exportRows.map((row) => [
          row.skuCode,
          lang === "ar" ? row.skuName.ar : row.skuName.en,
          row.locationCode,
          String(row.quantityG),
          String(row.currentWacPerG),
          String(row.stockValue),
        ]),
      });
      downloadBlob(blob, "main-inventory.xlsx");
    } catch {
      notify.error(t("inventory.exportExcelFailed"));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <ProtectedRoute check={inventoryDataAccess}>
      <PageContainer spacing="loose">
        <PageHeader
          icon={Boxes}
          iconTone="primary"
          title={t("inventoryData.title")}
          description={t("inventoryData.description")}
          actions={
            <Button size="sm" onClick={() => void exportExcel()} disabled={isExporting || exportRows.length === 0}>
              <FileSpreadsheet aria-hidden="true" />
              {t("inventory.exportExcel")}
            </Button>
          }
        />

        <StatusBanner
          tone={hasRisk ? "warning" : "success"}
          title={hasRisk ? t("inventoryData.riskTitle") : t("inventoryData.clearTitle")}
          description={hasRisk ? t("inventoryData.riskDescription") : t("inventoryData.clearDescription")}
        />

        <MiniKpiGrid>
          <MiniKpi
            icon={PackageSearch}
            label={t("inventoryData.totalSkus")}
            value={formatNumber(skuCount)}
            sub={t("inventoryData.totalSkusSub")}
            tone="info"
          />
          <MiniKpi
            icon={Boxes}
            label={t("inventoryData.totalQuantity")}
            value={formatQuantityG(totalQuantity(filteredStock))}
            sub={t("inventoryData.totalQuantitySub")}
            tone="default"
          />
          <MiniKpi
            icon={MapPin}
            label={t("inventoryData.locations")}
            value={formatNumber(locationCount)}
            sub={t("inventoryData.locationsSub")}
            tone="default"
          />
          <MiniKpi
            icon={TrendingUp}
            label={t("inventoryData.stockValue")}
            value={formatNumber(stockValue)}
            sub={t("inventoryData.stockValueSub")}
            tone="info"
          />
        </MiniKpiGrid>

        <CurrentStockSection
          rows={currentStock}
          language={lang}
          selectedLocationId={selectedLocationId}
          onLocationChange={(locationId) => {
            setSelectedLocationId(locationId);
            updateQuery({ location: locationId, stockSku: null, stockLocation: null });
          }}
          search={stockSearch}
          onSearchChange={(value) => {
            setStockSearch(value);
            updateQuery({ q: value, stockSku: null, stockLocation: null });
          }}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
