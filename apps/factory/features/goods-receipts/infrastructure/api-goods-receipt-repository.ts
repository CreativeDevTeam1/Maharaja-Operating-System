import type { CurrentStockResponse, GoodsReceiptDetailResponse, GoodsReceiptLineRequest, GoodsReceiptLineResponse, GoodsReceiptResponse, LocationResponse, Sku, Supplier } from "@maharaja/api/factory";
import { attachmentsApi, goodsReceiptsApi, inventoryApi, locationsApi, skusApi, suppliersApi } from "../../../lib/api";
import type { GoodsReceiptRepository, SaveReceiptInput } from "../application/goods-receipt-service";
import type { ReceiptEditInput, ReceiptLookups, SavedReceiptDetail, SavedReceiptSummary, SkuOption, SupplierOption } from "../domain/types";
import type { LineDetail } from "../domain/calculations";
import { isMainInventoryClassification } from "../../skus/domain/types";

const STORAGE_KEY = "maharaja_last_goods_receipt";
const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

function toSupplierOption(supplier: Supplier): SupplierOption {
  return { id: supplier.id, name: supplier.name, isActive: supplier.isActive };
}

function toReceivingLocationOption(location: LocationResponse) {
  return {
    id: location.id,
    code: location.code,
    nameEn: location.nameEn,
    nameAr: location.nameAr,
    isDefault: location.isDefault,
  };
}

// ponytail: perishability guessed from English name keywords, so it misses
// Arabic-only names and anything outside this list. It only makes expiry
// *required*, never unavailable. Upgrade path: a Perishable / ShelfLifeDays
// field on the SKU, set once by whoever creates the product card.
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
    unitOfMeasure: sku.unitOfMeasure,
    nameEn: sku.nameEn,
    nameAr: sku.nameAr,
    isActive: sku.isActive,
    perishable: isLikelyPerishable(sku),
    currentWac: stock.quantity > 0 ? stock.value / stock.quantity : 0,
    currentStock: stock.quantity,
  };
}

function validBatchId(value: string) {
  return value && value !== EMPTY_GUID ? value : "No batch";
}

function receiptTaxTreatment(value: GoodsReceiptLineResponse["taxTreatment"]) {
  return value === "taxable" ? value : value ? "exempt" : null;
}

function dueDateForTerms(invoiceDate: string, terms: "net-30" | "net-60") {
  const date = new Date(`${invoiceDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + (terms === "net-60" ? 60 : 30));
  return date.toISOString().slice(0, 10);
}

export function toGoodsReceiptLineRequest(item: LineDetail, invoiceDate = ""): GoodsReceiptLineRequest {
  const paymentTerms = item.line.paymentTerms === "net-60" ? "net-60" : "net-30";
  return {
    skuId: item.line.skuId,
    quantityReceived: item.quantity,
    unitCost: item.unitPrice,
    expiryDate: item.line.expiryDate || null,
    paymentType: item.line.paymentType,
    paymentTerms: item.line.paymentType === "credit" ? paymentTerms : null,
    dueDate: item.line.paymentType === "credit" ? (invoiceDate ? dueDateForTerms(invoiceDate, paymentTerms) : item.line.dueDate || null) : null,
    taxTreatment: item.line.taxTreatment,
    taxRate: item.taxRate,
  };
}

function toSavedSummary(response: GoodsReceiptDetailResponse): SavedReceiptSummary {
  return {
    purchaseInvoiceId: response.purchaseInvoiceId,
    invoiceNumber: response.invoiceNumber,
    supplier: response.supplierName,
    invoiceDate: response.invoiceDate,
    receivedDate: response.receivedDateUtc,
    backdatedDays: response.backdatedDays,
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
    uploadedInvoiceAttachment: "attachmentId" in response && response.attachmentId ? "Attached document" : "No attachment",
    attachmentId: "attachmentId" in response ? response.attachmentId : null,
    signedReceiptAttachmentId: "signedReceiptAttachmentId" in response ? response.signedReceiptAttachmentId : null,
    purchaseInvoiceId: response.purchaseInvoiceId,
    invoiceDate: response.invoiceDate,
    notes: "notes" in response ? response.notes : null,
    receivedDate: response.receivedDateUtc,
    backdatedDays: response.backdatedDays,
    // Recording a receipt enqueues a pending finance message; the push happens later in a
    // worker and nothing in this response reports its outcome. Claiming "Pushed" here
    // painted a dead-lettered export green.
    financialPushStatus: "Queued",
    auditReference: response.purchaseInvoiceId,
    totalQuantity: response.lines.reduce((sum, line) => sum + line.quantityReceived, 0),
    totalValue: response.totalAmount,
    lines: response.lines.map((line) => ({
      skuCode: line.skuCode,
      skuName: line.skuName,
      unitOfMeasure: line.unitOfMeasure,
      quantityGrams: line.quantityReceived,
      unitPricePerGram: line.unitCost,
      lineSubtotal: line.subtotal ?? line.totalAmount,
      taxAmount: line.taxAmount ?? 0,
      lineTotal: line.totalAmount,
      paymentType: line.paymentType ?? null,
      paymentTerms: line.paymentTerms ?? null,
      dueDate: line.dueDate ?? null,
      taxTreatment: receiptTaxTreatment(line.taxTreatment),
      taxRate: line.taxRate ?? null,
      generatedBatchId: validBatchId(line.inventoryBatchId),
      // Reported by the API, never re-derived here: unit cost is not the new WAC once
      // the SKU already holds stock at a different price.
      updatedStockQuantity: line.stockAfterReceiptG ?? null,
      previousWac: line.previousWac ?? null,
      newWac: line.newWac ?? null,
      wacPriceSpike:
        line.previousWac != null && line.newWac != null && line.previousWac > 0
          ? (line.newWac - line.previousWac) / line.previousWac > 0.1
          : false,
      expiryDate: line.expiryDate ?? null,
    })),
  };
}

function readLastSaved(): SavedReceiptDetail | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedReceiptDetail;
  } catch {
    return null;
  }
}

function mergeStoredAttachment(detail: SavedReceiptDetail) {
  const stored = readLastSaved();
  if (!stored || stored.purchaseInvoiceId !== detail.purchaseInvoiceId || !stored.attachmentId || stored.attachmentId !== detail.attachmentId) return detail;

  return {
    ...detail,
    uploadedInvoiceAttachment: stored.uploadedInvoiceAttachment,
  };
}

export class ApiGoodsReceiptRepository implements GoodsReceiptRepository {
  async getLookups(): Promise<ReceiptLookups> {
    const [supplierRows, skuRows, stockRows, locationRows] = await Promise.all([
      suppliersApi.list({ includeInactive: true }),
      skusApi.list({ includeInactive: true }),
      inventoryApi.currentStock().catch(() => [] as CurrentStockResponse[]),
      locationsApi.list({ type: "Factory", isActive: true }),
    ]);

    return {
      suppliers: supplierRows.map(toSupplierOption),
      skus: skuRows.filter((sku) => isMainInventoryClassification(sku.classification)).map((sku) => toSkuOption(stockRows, sku)),
      receivingLocations: locationRows
        .filter((location) => location.code === "FACTORY-MAIN")
        .map(toReceivingLocationOption),
      duplicateInvoiceNumbers: [],
    };
  }

  async save(input: SaveReceiptInput): Promise<SavedReceiptDetail> {
    let attachmentId: string | null = null;
    if (input.draft.attachment?.file) {
      const uploaded = await attachmentsApi.upload(input.draft.attachment.file);
      attachmentId = uploaded.id;
    }

    const response = await goodsReceiptsApi.record({
      supplierId: input.draft.supplierId,
      locationId: input.draft.locationId,
      // Blank means "no supplier reference typed" — the backend then generates a GRN-… number.
      invoiceNumber: input.draft.invoiceNumber.trim() || undefined,
      invoiceDate: `${input.draft.invoiceDate}T00:00:00.000Z`,
      notes: null,
      attachmentId,
      lines: input.details.map((item) => toGoodsReceiptLineRequest(item, input.draft.invoiceDate)),
    });

    const detail: SavedReceiptDetail = {
      receiptStatus: "Saved",
      supplier: response.supplierName,
      invoiceNumber: response.invoiceNumber,
      uploadedInvoiceAttachment: input.draft.attachment
        ? `${input.draft.attachment.name} - ${Math.ceil(input.draft.attachment.size / 1024)} KB`
        : "No attachment",
      attachmentId,
      signedReceiptAttachmentId: null,
      purchaseInvoiceId: response.purchaseInvoiceId,
      invoiceDate: response.invoiceDate,
      notes: null,
      receivedDate: response.receivedDateUtc,
      backdatedDays: response.backdatedDays,
      financialPushStatus: "Queued",
      auditReference: response.purchaseInvoiceId,
      totalQuantity: response.lines.reduce((sum, line) => sum + line.quantityReceived, 0),
      totalValue: input.totalValue,
      // The server is the only WAC authority. Re-deriving it here from cached lookup
      // stock silently disagreed with the batch whenever those lookups were stale.
      lines: toSavedDetail(response).lines.map((line, index) => {
        const source = input.details[index];
        if (!source) return line;
        return {
          ...line,
          lineSubtotal: source.lineSubtotal,
          taxAmount: source.taxAmount,
          lineTotal: source.lineTotal,
          paymentType: source.line.paymentType,
          paymentTerms: line.paymentTerms,
          dueDate: line.dueDate,
          taxTreatment: source.line.taxTreatment,
          taxRate: source.taxRate,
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

  async listSaved(status?: string): Promise<SavedReceiptSummary[]> {
    const receipts = await goodsReceiptsApi.list({ status, limit: 100, offset: 0 });
    return receipts.map(toSavedSummary);
  }

  async getSaved(id: string): Promise<SavedReceiptDetail | null> {
    try {
      return mergeStoredAttachment(toSavedDetail(await goodsReceiptsApi.get(id)));
    } catch {
      return null;
    }
  }

  async updateSaved(id: string, input: ReceiptEditInput): Promise<SavedReceiptDetail> {
    return toSavedDetail(await goodsReceiptsApi.update(id, {
      ...input,
      invoiceDate: `${input.invoiceDate}T00:00:00.000Z`,
    }));
  }

  async requestLateEdit(id: string, input: ReceiptEditInput): Promise<void> {
    await goodsReceiptsApi.requestLateEdit(id, {
      ...input,
      invoiceDate: `${input.invoiceDate}T00:00:00.000Z`,
    });
  }

  async voidSaved(id: string): Promise<SavedReceiptDetail> {
    return toSavedDetail(await goodsReceiptsApi.void(id));
  }

  async attachSignedReceipt(id: string, file: File): Promise<void> {
    const attachment = await attachmentsApi.upload(file);
    await goodsReceiptsApi.attachSignedReceipt(id, attachment.id);
  }

  async attachSupplierInvoice(id: string, file: File): Promise<void> {
    const attachment = await attachmentsApi.upload(file);
    await goodsReceiptsApi.attachSupplierInvoice(id, attachment.id);
  }

  loadLastSaved(): SavedReceiptDetail | null {
    return readLastSaved();
  }
}
