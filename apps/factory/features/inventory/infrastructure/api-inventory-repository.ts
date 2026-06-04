import type {
  BranchRequestResponse,
  CurrentStockResponse,
  EmployeeConsumptionResponse,
  GoodsReceiptDetailResponse,
  InventoryAdjustmentResponse,
  KitchenRequestResponse,
  LocationResponse,
  Sku,
} from "@maharaja/api/factory";
import {
  branchRequestsApi,
  deadLettersApi,
  employeeConsumptionsApi,
  factoryAdminApi,
  goodsReceiptsApi,
  inventoryAdjustmentsApi,
  inventoryApi,
  kitchenRequestsApi,
  locationsApi,
  skusApi,
} from "../../../lib/api";
import type { FactoryInventoryRepository } from "../application/inventory-service";
import type { Bilingual, CurrentStockItem, InventoryWorkspaceOverview, LowStockItem } from "../domain/types";

function bilingual(en: string, ar = en): Bilingual {
  return { en, ar };
}

function formatQuantityG(value: number) {
  if (!Number.isFinite(value)) return "0 g";
  if (Math.abs(value) >= 1000) return `${(value / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} kg`;
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} g`;
}

function formatMoney(value: number) {
  return `EGP ${value.toLocaleString("en-US", { maximumFractionDigits: value >= 100 ? 0 : 2 })}`;
}

function shortRef(prefix: string, value: string) {
  return `${prefix}-${value.slice(0, 8).toUpperCase()}`;
}

function ageLabel(value?: string | null) {
  if (!value) return "-";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "-";
  const hours = Math.max(0, Math.round((Date.now() - then) / 3_600_000));
  if (hours >= 24) return `${Math.floor(hours / 24)} d`;
  if (hours >= 1) return `${hours} h`;
  return "<1 h";
}

function mapCurrentStock(row: CurrentStockResponse): CurrentStockItem {
  return {
    skuId: row.skuId,
    skuCode: row.skuCode,
    skuName: bilingual(row.skuNameEn),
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
      name: bilingual(`${item.skuName.en} · ${item.locationCode}`),
      value: formatQuantityG(item.quantityG),
      reorder: item.quantityG <= 0 ? "Review" : formatQuantityG(item.quantityG * 2),
    }));
}

function locationLabel(locations: Map<string, LocationResponse>, id?: string | null, fallback = "Factory") {
  if (!id) return fallback;
  const row = locations.get(id);
  return row ? `${row.code} - ${row.nameEn}` : fallback;
}

function skuLabel(skus: Map<string, Sku>, skuId: string) {
  const row = skus.get(skuId);
  return row ? `${row.code} - ${row.nameEn}` : skuId;
}

function statusTone(status: string) {
  const normalized = status.toLowerCase();
  if (normalized.includes("reject") || normalized.includes("discrep")) return "danger" as const;
  if (normalized.includes("partial") || normalized.includes("pending") || normalized.includes("open")) return "warning" as const;
  return "info" as const;
}

function stockForSku(rows: CurrentStockResponse[], skuId: string) {
  return rows.filter((row) => row.skuId === skuId).reduce((sum, row) => ({
    quantity: sum.quantity + row.quantityG,
    value: sum.value + row.stockValue,
  }), { quantity: 0, value: 0 });
}

function sum<T>(rows: T[], selector: (row: T) => number) {
  return rows.reduce((total, row) => total + selector(row), 0);
}

export class ApiFactoryInventoryRepository implements FactoryInventoryRepository {
  async getWorkspaceOverview(): Promise<InventoryWorkspaceOverview> {
    const [stockRows, receiptRows, kitchenRows, branchRows, consumptionRows, adjustmentRows, deadLetters, dashboard, locations, skus] = await Promise.all([
      inventoryApi.currentStock().catch(() => [] as CurrentStockResponse[]),
      goodsReceiptsApi.list({ limit: 100, offset: 0 }).catch(() => [] as GoodsReceiptDetailResponse[]),
      kitchenRequestsApi.list({ limit: 100, offset: 0 }).catch(() => [] as KitchenRequestResponse[]),
      branchRequestsApi.list({ limit: 100, offset: 0 }).catch(() => [] as BranchRequestResponse[]),
      employeeConsumptionsApi.list({ limit: 100, offset: 0 }).catch(() => [] as EmployeeConsumptionResponse[]),
      inventoryAdjustmentsApi.list({ limit: 100, offset: 0 }).catch(() => [] as InventoryAdjustmentResponse[]),
      deadLettersApi.list({ destination: "Financial", limit: 100 }).catch(() => []),
      factoryAdminApi.dashboard().catch(() => null),
      locationsApi.list({ isActive: true }).catch(() => [] as LocationResponse[]),
      skusApi.list({ includeInactive: true }).catch(() => [] as Sku[]),
    ]);

    const currentStock = stockRows.map(mapCurrentStock);
    const lowStock = stockToLowStock(currentStock);
    const locationsById = new Map(locations.map((row) => [row.id, row]));
    const skusById = new Map(skus.map((row) => [row.id, row]));
    const failedFinancialIds = new Set(deadLetters.map((row: { recordId: string }) => row.recordId));

    const wacSpikes = receiptRows
      .flatMap((receipt) =>
        receipt.lines.map((line) => {
          const stock = stockForSku(stockRows, line.skuId);
          const currentWac = stock.quantity > 0 ? stock.value / stock.quantity : 0;
          const delta = currentWac > 0 ? ((line.unitCost - currentWac) / currentWac) * 100 : 0;
          return {
            name: bilingual(line.skuName),
            delta: `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}%`,
            previousWac: formatMoney(currentWac),
            rawDelta: Math.abs(delta),
          };
        }),
      )
      .filter((row) => Number.isFinite(row.rawDelta) && row.rawDelta > 0)
      .sort((a, b) => b.rawDelta - a.rawDelta)
      .slice(0, 4)
      .map(({ rawDelta, ...row }) => row);

    const deliveryExceptions = [
      ...kitchenRows.filter((row) => row.status.toLowerCase().includes("discrep") || row.status.toLowerCase().includes("partial")),
      ...branchRows.filter((row) => row.status.toLowerCase().includes("discrep") || row.status.toLowerCase().includes("partial")),
    ]
      .slice(0, 5)
      .map((row) => ({
        ref: shortRef("branchLocationId" in row ? "BR" : "KR", row.id),
        party: bilingual("branchLocationId" in row ? locationLabel(locationsById, row.branchLocationId, "Branch") : "Kitchen"),
        age: ageLabel(row.dispatchedAt ?? row.approvedAt ?? row.submittedAt),
        lines: String(row.lines.length),
        note: bilingual(row.status.replaceAll("_", " ")),
      }));

    const financeFailures = (deadLetters as Array<{ id: string; recordId: string; destination: string; finalError: string }>).slice(0, 5).map((row) => ({
      ref: shortRef("FIN", row.id),
      party: bilingual(row.destination),
      amount: "Pending",
      failureNote: bilingual(row.finalError),
    }));

    const goodsReceiving = {
      receiptLines: receiptRows.slice(0, 5).map((row) => ({
        ref: row.invoiceNumber || shortRef("GR", row.purchaseInvoiceId),
        supplier: bilingual(row.supplierName),
        lines: row.lines.length,
        status: row.status.toLowerCase().includes("void") ? "complete" as const : row.lines.length > 1 ? "partial" as const : "open" as const,
        age: ageLabel(row.receivedDateUtc),
      })),
      invoiceUploads: receiptRows.slice(0, 5).map((row) => ({
        ref: row.invoiceNumber || shortRef("GR", row.purchaseInvoiceId),
        supplier: bilingual(row.supplierName),
        uploaded: Boolean(row.attachmentId),
      })),
      wacUpdates: wacSpikes.map((row) => ({
        sku: row.name,
        previousWac: row.previousWac,
        currentWac: row.delta,
        delta: row.delta,
      })),
      financePush: receiptRows.slice(0, 4).map((row) => ({
        ref: row.invoiceNumber || shortRef("INV", row.purchaseInvoiceId),
        party: bilingual(row.supplierName),
        amount: formatMoney(row.totalAmount),
        status: failedFinancialIds.has(row.purchaseInvoiceId) ? "failed" as const : "pushed" as const,
      })),
    };

    const kitchenDispatch = {
      approved: kitchenRows.filter((row) => row.approvedAt && !row.dispatchedAt).slice(0, 5).map((row) => ({
        ref: shortRef("KR", row.id),
        station: bilingual("Kitchen"),
        lines: row.lines.length,
        age: ageLabel(row.approvedAt),
        aged: ageLabel(row.approvedAt).includes("d"),
      })),
      partial: kitchenRows.filter((row) => row.status.toLowerCase().includes("partial") || row.status.toLowerCase().includes("discrep")).slice(0, 5).map((row) => ({
        ref: shortRef("KR", row.id),
        station: bilingual("Kitchen"),
        issued: Math.round(row.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0)),
        total: Math.round(row.lines.reduce((sum, line) => sum + line.requestedQtyG, 0)),
        missing: bilingual(row.status.replaceAll("_", " ")),
      })),
      pending: kitchenRows.filter((row) => row.approvedAt && !row.dispatchedAt).slice(0, 4).map((row) => ({
        ref: shortRef("KR", row.id),
        station: bilingual("Kitchen"),
        lines: row.lines.length,
        approved: bilingual(ageLabel(row.approvedAt)),
      })),
      deliveryLedger: kitchenRows.filter((row) => row.dispatchedAt).slice(0, 3).map((row) => ({
        ref: shortRef("DL", row.id),
        station: bilingual("Kitchen"),
        balance: bilingual(row.receivedAt ? "Settled" : "Open"),
        tone: row.receivedAt ? "success" as const : "warning" as const,
      })),
    };

    const branchDistribution = {
      gmApproved: branchRows.filter((row) => row.approvedAt).slice(0, 5).map((row) => ({
        ref: row.externalRequestNumber ?? shortRef("BR", row.id),
        branch: bilingual(locationLabel(locationsById, row.branchLocationId, "Branch")),
        lines: row.lines.length,
        approved: bilingual(ageLabel(row.approvedAt)),
      })),
      dispatchQty: branchRows.filter((row) => row.dispatchedAt).slice(0, 3).map((row) => {
        const approved = sum(row.lines, (line) => line.approvedQtyG ?? 0);
        const dispatched = sum(row.lines, (line) => line.dispatchedQtyG ?? line.approvedQtyG ?? 0);
        return {
          ref: row.externalRequestNumber ?? shortRef("BR", row.id),
          branch: bilingual(locationLabel(locationsById, row.branchLocationId, "Branch")),
          approved: formatQuantityG(approved),
          dispatched: formatQuantityG(dispatched),
          variance: formatQuantityG(dispatched - approved),
          tone: dispatched === approved ? "success" as const : "warning" as const,
        };
      }),
      confirmation: branchRows.filter((row) => row.dispatchedAt).slice(0, 4).map((row) => ({
        ref: row.externalRequestNumber ?? shortRef("BR", row.id),
        branch: bilingual(locationLabel(locationsById, row.branchLocationId, "Branch")),
        confirmed: Boolean(row.receivedAt),
        note: bilingual(row.receivedAt ? "Confirmed" : row.status.replaceAll("_", " ")),
      })),
    };

    const employeeLines = consumptionRows.flatMap((row) => row.lines.map((line) => ({ row, line })));
    const approvedConsumption = employeeLines.filter(({ row }) => row.status.toLowerCase().includes("approved"));
    const pendingConsumption = employeeLines.filter(({ row }) => row.status.toLowerCase().includes("pending"));
    const rejectedConsumption = employeeLines.filter(({ row }) => row.status.toLowerCase().includes("reject"));
    const totalConsumptionQty = sum(employeeLines, ({ line }) => line.quantityG);
    const approvedConsumptionQty = sum(approvedConsumption, ({ line }) => line.quantityG);
    const pendingConsumptionQty = sum(pendingConsumption, ({ line }) => line.quantityG);
    const rejectedConsumptionQty = sum(rejectedConsumption, ({ line }) => line.quantityG);

    const employeeConsumption = {
      todays: employeeLines.slice(0, 5).map(({ row, line }) => ({
        employee: bilingual(row.consumptionNumber),
        sku: bilingual(skuLabel(skusById, line.skuId)),
        grams: formatQuantityG(line.quantityG),
        status: row.status.toLowerCase().includes("approved") ? "approved" as const : row.status.toLowerCase().includes("reject") ? "rejected" as const : "pending" as const,
      })),
      pendingGm: pendingConsumption.slice(0, 6).map(({ row, line }) => ({
        employee: bilingual(row.consumptionNumber),
        sku: bilingual(skuLabel(skusById, line.skuId)),
        grams: formatQuantityG(line.quantityG),
        submitted: ageLabel(row.consumptionDate),
      })),
      approvedToday: approvedConsumption.slice(0, 5).map(({ row, line }) => ({
        employee: bilingual(row.consumptionNumber),
        sku: bilingual(skuLabel(skusById, line.skuId)),
        grams: formatQuantityG(line.quantityG),
      })),
      totals: [
        { label: bilingual("Total"), value: formatQuantityG(totalConsumptionQty), tone: "default" as const },
        { label: bilingual("Approved"), value: formatQuantityG(approvedConsumptionQty), tone: "success" as const },
        { label: bilingual("Pending"), value: formatQuantityG(pendingConsumptionQty), tone: "warning" as const },
        { label: bilingual("Rejected"), value: formatQuantityG(rejectedConsumptionQty), tone: "danger" as const },
      ],
    };

    const inventoryAdjustments = {
      pending: adjustmentRows.filter((row) => row.status.toLowerCase().includes("pending")).slice(0, 9).map((row) => ({
        ref: row.adjustmentNumber,
        type: bilingual(row.reasonCode),
        description: bilingual(row.notes || row.status.replaceAll("_", " ")),
        qty: formatQuantityG(sum(row.lines, (line) => Math.abs(line.quantityG))),
        tone: statusTone(row.status),
      })),
      approvedWeek: adjustmentRows.filter((row) => row.status.toLowerCase().includes("approved")).slice(0, 3).map((row) => ({
        ref: row.adjustmentNumber,
        type: bilingual(row.reasonCode),
        description: bilingual(row.notes || "Approved adjustment"),
        qty: formatQuantityG(sum(row.lines, (line) => Math.abs(line.quantityG))),
        approvedBy: "GM",
      })),
      rejectedWeek: adjustmentRows.filter((row) => row.status.toLowerCase().includes("reject")).slice(0, 3).map((row) => ({
        ref: row.adjustmentNumber,
        type: bilingual(row.reasonCode),
        description: bilingual(row.notes || "Rejected adjustment"),
        qty: formatQuantityG(sum(row.lines, (line) => Math.abs(line.quantityG))),
        reason: bilingual(row.notes || row.status.replaceAll("_", " ")),
      })),
    };

    const documents = {
      purchaseInvoices: goodsReceiving.financePush,
      transferVouchers: [
        ...branchRows.filter((row) => row.dispatchVoucherId).slice(0, 2).map((row) => ({
          ref: shortRef("TV", row.dispatchVoucherId as string),
          branch: bilingual(locationLabel(locationsById, row.branchLocationId, "Branch")),
          lines: row.lines.length,
          status: row.receivedAt ? "issued" as const : "pending" as const,
        })),
        ...kitchenRows.filter((row) => row.dispatchVoucherId).slice(0, 2).map((row) => ({
          ref: shortRef("TV", row.dispatchVoucherId as string),
          branch: bilingual("Kitchen"),
          lines: row.lines.length,
          status: row.receivedAt ? "issued" as const : "pending" as const,
        })),
      ].slice(0, 4),
      stockMovements: [
        { label: bilingual("Receipts"), value: String(receiptRows.length), tone: "success" as const },
        { label: bilingual("Kitchen dispatches"), value: String(kitchenRows.filter((row) => row.dispatchedAt).length), tone: "info" as const },
        { label: bilingual("Branch dispatches"), value: String(branchRows.filter((row) => row.dispatchedAt).length), tone: "info" as const },
        { label: bilingual("Adjustments"), value: String(adjustmentRows.length), tone: "warning" as const },
        { label: bilingual("Failed finance pushes"), value: String(financeFailures.length), tone: "danger" as const },
      ],
      deliveryLedgers: [
        ...branchRows.filter((row) => row.dispatchedAt).slice(0, 2).map((row) => ({
          ref: shortRef("DL", row.id),
          party: bilingual(locationLabel(locationsById, row.branchLocationId, "Branch")),
          open: !row.receivedAt,
          entries: row.lines.length,
        })),
        ...kitchenRows.filter((row) => row.dispatchedAt).slice(0, 2).map((row) => ({
          ref: shortRef("DL", row.id),
          party: bilingual("Kitchen"),
          open: !row.receivedAt,
          entries: row.lines.length,
        })),
      ].slice(0, 4),
      financialPushLog: [
        { label: bilingual("Failed"), value: String(financeFailures.length), tone: financeFailures.length ? "danger" as const : "default" as const },
        { label: bilingual("Pending outbound"), value: String(dashboard?.pendingFinancialOutboundCount ?? 0), tone: dashboard?.pendingFinancialOutboundCount ? "warning" as const : "default" as const },
        { label: bilingual("Approved requests"), value: String(dashboard?.pendingApprovalCount ?? 0), tone: "default" as const },
      ],
    };

    const overview: InventoryWorkspaceOverview = {
      urgentCount: lowStock.length + deliveryExceptions.length + financeFailures.length,
      pendingCount:
        (dashboard?.pendingApprovalCount ?? 0) +
        kitchenRows.filter((row) => row.status.toLowerCase().includes("pending")).length +
        branchRows.filter((row) => row.status.toLowerCase().includes("pending")).length,
      goodsReceiving,
      kitchenDispatch,
      branchDistribution,
      employeeConsumption,
      inventoryAdjustments,
      currentStock,
      alerts: {
        lowStock,
        expiry: [],
        wacSpikes,
        deliveryExceptions,
        financeFailures,
      },
      documents,
    };

    return overview;
  }
}
