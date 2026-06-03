import type { CurrentStockResponse, GoodsReceiptDetailResponse, GoodsReceiptResponse, Sku, Supplier } from "@maharaja/api/factory";
import { goodsReceiptsApi, inventoryApi, skusApi, suppliersApi } from "../../../lib/api";
import type { GoodsReceiptRepository, SaveReceiptInput } from "../application/goods-receipt-service";
import type { ReceiptLookups, SavedReceiptDetail, SavedReceiptSummary, SkuOption, SupplierOption } from "../domain/types";

const STORAGE_KEY = "maharaja_last_goods_receipt";
const FACTORY_MAIN_LOCATION_ID = "aaaaaaaa-0000-0000-0000-000000000001";
const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

function toSupplierOption(supplier: Supplier): SupplierOption {
  return { id: supplier.id, name: supplier.name, isActive: supplier.isActive };
}

function isLikelyPerishable(sku: Sku): boolean {
  const text = `${sku.nameEn} ${sku.nameAr} ${sku.classification}`.toLowerCase();
  return ["chicken", "meat", "fish", "cream", "dairy", "milk", "cheese", "fresh"].some((keyword) => text.includes(keyword));
}

function stockForSku(rows: CurrentStockResponse[], skuId: string) {
  return rows
    .filter((row) => row.skuId === skuId)
    .reduce(
      (acc, row) => ({
        quantity: acc.quantity + row.quantityG,
        value: acc.value + row.stockValue,
      }),
      { quantity: 0, value: 0 },
    );
}

function toSkuOption(stockRows: CurrentStockResponse[], sku: Sku): SkuOption {
  const stock = stockForSku(stockRows, sku.id);
  return {
    id: sku.id,
    code: sku.code,
    name: sku.nameEn,
    isActive: sku.isActive,
    perishable: isLikelyPerishable(sku),
    currentWac: stock.quantity > 0 ? stock.value / stock.quantity : 0,
    currentStock: stock.quantity,
  };
}

function invoiceTypeLabel(value: SaveReceiptInput["draft"]["invoiceType"], fallback: string) {
  if (value === "cash-tax") return "Cash with tax";
  if (value === "cash-no-tax") return "Cash without tax";
  if (value === "postponed-tax") return "Postponed with tax";
  if (value === "postponed-no-tax") return "Postponed without tax";
  return fallback;
}

function paymentTermsLabel(value: SaveReceiptInput["draft"]["paymentTerms"]) {
  if (value === "net-30") return "Net 30";
  if (value === "net-60") return "Net 60";
  return "Custom due date";
}

function validBatchId(value: string) {
  return value && value !== EMPTY_GUID ? value : "No batch";
}

function toSavedSummary(response: GoodsReceiptDetailResponse): SavedReceiptSummary {
  return {
    purchaseInvoiceId: response.purchaseInvoiceId,
    invoiceNumber: response.invoiceNumber,
    supplier: response.supplierName,
    invoiceDate: response.invoiceDate,
    receivedDate: response.receivedDateUtc,
    status: response.status,
    lineCount: response.lines.length,
    totalQuantity: response.lines.reduce((sum, line) => sum + line.quantityReceived, 0),
    totalValue: response.totalAmount,
  };
}

function toSavedDetail(response: GoodsReceiptDetailResponse | GoodsReceiptResponse): SavedReceiptDetail {
  return {
    receiptStatus: "status" in response ? response.status : "Saved",
    supplier: response.supplierName,
    invoiceNumber: response.invoiceNumber,
    invoiceType: "Recorded receipt",
    paymentTerms: "Not available",
    dueDate: null,
    uploadedInvoiceAttachment: "No attachment",
    purchaseInvoiceId: response.purchaseInvoiceId,
    financialPushStatus: "Pushed",
    auditReference: response.purchaseInvoiceId,
    totalQuantity: response.lines.reduce((sum, line) => sum + line.quantityReceived, 0),
    totalValue: response.totalAmount,
    lines: response.lines.map((line) => ({
      skuCode: line.skuCode,
      skuName: line.skuName,
      quantityGrams: line.quantityReceived,
      unitPricePerGram: line.unitCost,
      lineTotal: line.totalAmount,
      generatedBatchId: validBatchId(line.inventoryBatchId),
      updatedStockQuantity: line.quantityReceived,
      previousWac: 0,
      newWac: line.unitCost,
      wacPriceSpike: false,
      expiryDate: line.expiryDate ?? null,
    })),
  };
}

export class ApiGoodsReceiptRepository implements GoodsReceiptRepository {
  async getLookups(): Promise<ReceiptLookups> {
    const [supplierRows, skuRows, stockRows] = await Promise.all([
      suppliersApi.list({ includeInactive: true }),
      skusApi.list({ includeInactive: true }),
      inventoryApi.currentStock().catch(() => [] as CurrentStockResponse[]),
    ]);

    return {
      suppliers: supplierRows.map(toSupplierOption),
      skus: skuRows.map((sku) => toSkuOption(stockRows, sku)),
      duplicateInvoiceNumbers: [],
    };
  }

  async save(input: SaveReceiptInput): Promise<SavedReceiptDetail> {
    const response = await goodsReceiptsApi.record({
      invoiceNumber: input.draft.invoiceNumber.trim(),
      supplierId: input.draft.supplierId,
      locationId: FACTORY_MAIN_LOCATION_ID,
      invoiceDate: `${input.draft.invoiceDate}T00:00:00.000Z`,
      vatRate: input.draft.invoiceType.endsWith("-tax") ? 14 : 0,
      notes: null,
      attachmentId: null,
      lines: input.details.map((item) => ({
        skuId: item.line.skuId,
        quantityReceived: item.quantity,
        unitCost: item.unitPrice,
        expiryDate: item.line.expiryDate || null,
      })),
    });

    const detail: SavedReceiptDetail = {
      receiptStatus: "Saved",
      supplier: response.supplierName,
      invoiceNumber: response.invoiceNumber,
      invoiceType: invoiceTypeLabel(input.draft.invoiceType, input.invoiceTypeLabel),
      paymentTerms: paymentTermsLabel(input.draft.paymentTerms),
      dueDate: input.draft.invoiceType.startsWith("postponed") ? input.draft.dueDate || null : null,
      uploadedInvoiceAttachment: input.draft.attachment
        ? `${input.draft.attachment.name} - ${Math.ceil(input.draft.attachment.size / 1024)} KB`
        : "No attachment",
      purchaseInvoiceId: response.purchaseInvoiceId,
      financialPushStatus: "Pushed",
      auditReference: response.purchaseInvoiceId,
      totalQuantity: response.lines.reduce((sum, line) => sum + line.quantityReceived, 0),
      totalValue: response.totalAmount,
      lines: response.lines.map((line) => {
        const original = input.details.find((item) => item.line.skuId === line.skuId);
        const previousWac = original?.sku?.currentWac ?? 0;
        const stockBefore = original?.sku?.currentStock ?? 0;
        const newWac =
          stockBefore + line.quantityReceived > 0
            ? (stockBefore * previousWac + line.totalAmount) / (stockBefore + line.quantityReceived)
            : line.unitCost;
        const lineWacChange = previousWac > 0 ? ((newWac - previousWac) / previousWac) * 100 : 0;

        return {
          skuCode: line.skuCode,
          skuName: line.skuName,
          quantityGrams: line.quantityReceived,
          unitPricePerGram: line.unitCost,
          lineTotal: line.totalAmount,
          generatedBatchId: validBatchId(line.inventoryBatchId),
          updatedStockQuantity: stockBefore + line.quantityReceived,
          previousWac,
          newWac,
          wacPriceSpike: lineWacChange > 10,
          expiryDate: line.expiryDate ?? null,
        };
      }),
    };

    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(detail));
      }
    } catch {
      // Saved-result page falls back to demo data if browser storage is unavailable.
    }

    return detail;
  }

  async listSaved(): Promise<SavedReceiptSummary[]> {
    const receipts = await goodsReceiptsApi.list({ limit: 100, offset: 0 });
    return receipts.map(toSavedSummary);
  }

  async getSaved(id: string): Promise<SavedReceiptDetail | null> {
    try {
      return toSavedDetail(await goodsReceiptsApi.get(id));
    } catch {
      return null;
    }
  }

  async voidSaved(id: string): Promise<SavedReceiptDetail> {
    return toSavedDetail(await goodsReceiptsApi.void(id));
  }

  loadLastSaved(): SavedReceiptDetail | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as SavedReceiptDetail;
    } catch {
      return null;
    }
  }
}
