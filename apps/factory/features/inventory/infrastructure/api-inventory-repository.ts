import { inventoryApi } from "../../../lib/api";
import type { FactoryInventoryRepository } from "../application/inventory-service";
import type { CurrentStockItem, InventoryWorkspaceOverview, LowStockItem } from "../domain/types";
import { mockInventoryWorkspaceOverview } from "./mock-inventory-repository";

function formatQuantityG(value: number) {
  if (!Number.isFinite(value)) return "0 g";
  if (Math.abs(value) >= 1000) return `${(value / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} kg`;
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} g`;
}

function mapCurrentStock(row: Awaited<ReturnType<typeof inventoryApi.currentStock>>[number]): CurrentStockItem {
  return {
    skuId: row.skuId,
    skuCode: row.skuCode,
    skuName: {
      en: row.skuNameEn,
      ar: row.skuNameEn,
    },
    locationId: row.locationId,
    locationCode: row.locationCode,
    quantityG: row.quantityG,
    currentWacPerG: row.currentWacPerG,
    stockValue: row.stockValue,
  };
}

function stockToLowStock(items: CurrentStockItem[]): LowStockItem[] {
  return [...items]
    .sort((a, b) => a.quantityG - b.quantityG)
    .slice(0, 5)
    .map((item) => ({
      name: {
        en: `${item.skuName.en} · ${item.locationCode}`,
        ar: `${item.skuName.ar} · ${item.locationCode}`,
      },
      value: formatQuantityG(item.quantityG),
      reorder: "—",
    }));
}

function urgentCount(overview: InventoryWorkspaceOverview) {
  return (
    overview.alerts.lowStock.length +
    overview.alerts.expiry.length +
    overview.alerts.deliveryExceptions.length +
    overview.alerts.financeFailures.length
  );
}

export class ApiFactoryInventoryRepository implements FactoryInventoryRepository {
  async getWorkspaceOverview(): Promise<InventoryWorkspaceOverview> {
    const currentStock = (await inventoryApi.currentStock()).map(mapCurrentStock);
    const lowStock = stockToLowStock(currentStock);

    const overview: InventoryWorkspaceOverview = {
      ...mockInventoryWorkspaceOverview,
      currentStock,
      alerts: {
        ...mockInventoryWorkspaceOverview.alerts,
        lowStock,
      },
    };

    return {
      ...overview,
      urgentCount: urgentCount(overview),
    };
  }
}
