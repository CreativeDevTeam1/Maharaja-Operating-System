"use client";

import * as React from "react";
import { Boxes, FileSpreadsheet, ShoppingCart, MapPin, PackageSearch, TrendingUp } from "lucide-react";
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
import { isLowStock, quantityToOrder, type CurrentStockItem, type LanguageCode } from "../domain/types";
import { CurrentStockSection, filterCurrentStockRows } from "./sections/current-stock";

// Main warehouse only: kitchen managers hold inventory.view for their kitchen stock, not for this page.
const inventoryDataAccess: PermissionCheck = { allOf: ["inventory.view"], roles: ["inventory_manager"] };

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
  const [isExporting, setIsExporting] = React.useState(false);
  const lang: LanguageCode = language === "ar" ? "ar" : "en";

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
  const exportRows = filterCurrentStockRows(currentStock, lang, "");
  // Emptiest first, so the order list starts with what has run out.
  const lowStockRows = exportRows.filter(isLowStock)
    .sort((a, b) => a.quantityG / Math.max(a.lowStockThresholdG ?? 1, 1) - b.quantityG / Math.max(b.lowStockThresholdG ?? 1, 1));
  const stockValue = currentStock.reduce((total, row) => total + row.stockValue, 0);
  const skuCount = new Set(currentStock.map((row) => row.skuId)).size;
  const locationCount = new Set(currentStock.map((row) => row.locationId)).size;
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

  async function exportLowStock() {
    setIsExporting(true);
    try {
      const blob = await reportExportApi.xlsx({
        titleEn: "Low stock to order",
        titleAr: "أصناف منخفضة للطلب",
        columns: [
          { key: "sku", labelEn: "SKU", labelAr: "رمز الصنف" },
          { key: "item", labelEn: "Item", labelAr: "الصنف" },
          { key: "unit", labelEn: "Unit", labelAr: "الوحدة" },
          { key: "onHand", labelEn: "On hand", labelAr: "الرصيد الحالي" },
          { key: "reorderAt", labelEn: "Reorder at", labelAr: "حد إعادة الطلب" },
          { key: "toOrder", labelEn: "To order", labelAr: "الكمية المطلوب طلبها" },
        ],
        rows: lowStockRows.map((row) => [
          row.skuCode,
          lang === "ar" ? row.skuName.ar : row.skuName.en,
          row.unitOfMeasure,
          String(row.quantityG),
          String(row.lowStockThresholdG ?? ""),
          String(quantityToOrder(row)),
        ]),
      });
      downloadBlob(blob, "low-stock-to-order.xlsx");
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
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void exportLowStock()} disabled={isExporting || lowStockRows.length === 0}>
                <ShoppingCart aria-hidden="true" />
                {lang === "ar" ? `تصدير المخزون المنخفض (${lowStockRows.length})` : `Export low stock (${lowStockRows.length})`}
              </Button>
              <Button size="sm" onClick={() => void exportExcel()} disabled={isExporting || exportRows.length === 0}>
                <FileSpreadsheet aria-hidden="true" />
                {t("inventory.exportExcel")}
              </Button>
            </div>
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
            value={formatQuantityG(totalQuantity(currentStock))}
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
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
