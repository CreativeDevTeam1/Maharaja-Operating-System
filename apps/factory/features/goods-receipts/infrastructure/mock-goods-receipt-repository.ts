import type { Sku, Supplier } from "@maharaja/api/factory";
import { skusApi, suppliersApi } from "../../../lib/api";
import type { GoodsReceiptRepository, SaveReceiptInput } from "../application/goods-receipt-service";
import { isMainInventoryClassification } from "../../skus/domain/types";
import type { ReceiptEditInput, ReceiptLookups, ReceivingLocationOption, SavedReceiptDetail, SavedReceiptSummary, SkuOption, SupplierOption } from "../domain/types";

const STORAGE_KEY = "maharaja_last_goods_receipt";

const fallbackSuppliers: SupplierOption[] = [
  { id: "sup-001", name: "Al-Noor Trading", isActive: true },
  { id: "sup-002", name: "Gulf Supply Co.", isActive: true },
  { id: "sup-inactive", name: "Inactive Produce Vendor", isActive: false },
];

const fallbackSkus: SkuOption[] = [
  { id: "sku-flour", code: "RAW-001", name: "Flour Type 55", unitOfMeasure: "g", isActive: true, perishable: false, currentWac: 0.018, currentStock: 820_000 },
  { id: "sku-cream", code: "RAW-014", name: "Heavy Cream", unitOfMeasure: "g", isActive: true, perishable: true, currentWac: 0.095, currentStock: 64_000 },
  { id: "sku-saffron", code: "RAW-044", name: "Saffron Strands", unitOfMeasure: "g", isActive: true, perishable: false, currentWac: 8.5, currentStock: 900 },
  { id: "sku-old", code: "RAW-099", name: "Inactive Tomato Base", unitOfMeasure: "g", isActive: false, perishable: true, currentWac: 0.047, currentStock: 0 },
];

const fallbackReceivingLocations: ReceivingLocationOption[] = [
  {
    id: "aaaaaaaa-0000-0000-0000-000000000001",
    code: "FACTORY-MAIN",
    nameEn: "Main Factory Inventory",
    nameAr: "مخزون المصنع الرئيسي",
    isDefault: true,
  },
];

const duplicateInvoiceNumbers = ["INV-9913", "INV-9914", "GULF-2026-018"];

function toSupplierOption(supplier: Supplier): SupplierOption {
  return { id: supplier.id, name: supplier.name, isActive: supplier.isActive };
}

function toSkuOption(sku: Sku, index: number): SkuOption {
  const lower = `${sku.nameEn} ${sku.classification}`.toLowerCase();
  const perishable =
    lower.includes("cream") || lower.includes("dairy") || lower.includes("fresh") || lower.includes("cheese");
  const wacByIndex = [0.018, 0.095, 8.5, 0.032, 0.067];
  const stockByIndex = [820_000, 64_000, 900, 240_000, 120_000];
  return {
    id: sku.id,
    code: sku.code,
    name: sku.nameEn,
    unitOfMeasure: sku.unitOfMeasure,
    isActive: sku.isActive,
    perishable,
    currentWac: wacByIndex[index % wacByIndex.length],
    currentStock: stockByIndex[index % stockByIndex.length],
  };
}

function randomKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().slice(0, 8).toUpperCase();
  }
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

function newLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export { newLineId };

export class MockGoodsReceiptRepository implements GoodsReceiptRepository {
  async getLookups(): Promise<ReceiptLookups> {
    const [supplierRows, skuRows] = await Promise.all([
      suppliersApi.list({ includeInactive: true }).catch(() => [] as Supplier[]),
      skusApi.list({ includeInactive: true }).catch(() => [] as Sku[]),
    ]);
    return {
      suppliers: supplierRows.length ? supplierRows.map(toSupplierOption) : fallbackSuppliers,
      skus: skuRows.length ? skuRows.filter((sku) => isMainInventoryClassification(sku.classification)).map(toSkuOption) : fallbackSkus,
      receivingLocations: fallbackReceivingLocations,
      duplicateInvoiceNumbers,
    };
  }

  async save(input: SaveReceiptInput): Promise<SavedReceiptDetail> {
    await new Promise((resolve) => setTimeout(resolve, 650));

    const idempotencyKey = randomKey();
    const purchaseInvoiceId = `PI-${new Date().getFullYear()}-${idempotencyKey.slice(0, 4)}`;
    const financialPushStatus = input.financeWarning ? "Queued retry" : "Pushed";

    const detail: SavedReceiptDetail = {
      receiptStatus: "Saved",
      supplier: input.supplier?.name ?? "Unknown supplier",
      invoiceNumber: `GRN-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomKey()}`,
      uploadedInvoiceAttachment: input.draft.attachment
        ? `${input.draft.attachment.name} - ${Math.ceil(input.draft.attachment.size / 1024)} KB`
        : "No attachment",
      attachmentId: null,
      signedReceiptAttachmentId: null,
      purchaseInvoiceId,
      invoiceDate: `${input.draft.invoiceDate}T00:00:00.000Z`,
      notes: null,
      receivedDate: new Date().toISOString(),
      backdatedDays: 0,
      financialPushStatus,
      auditReference: `AUD-${idempotencyKey}-${Date.now().toString().slice(-5)}`,
      totalQuantity: input.totalQuantity,
      totalValue: input.totalValue,
      lines: input.details.map((item, index) => {
        const previousWac = item.sku?.currentWac ?? 0;
        const stockBefore = item.sku?.currentStock ?? 0;
        const newWac =
          stockBefore + item.quantity > 0
            ? (stockBefore * previousWac + item.lineSubtotal) / (stockBefore + item.quantity)
            : item.unitPrice;
        const lineWacChange = previousWac > 0 ? ((newWac - previousWac) / previousWac) * 100 : 0;
        return {
          skuCode: item.sku?.code ?? "SKU",
          skuName: item.sku?.name ?? "Unknown SKU",
          unitOfMeasure: item.sku?.unitOfMeasure ?? "unit",
          quantityGrams: item.quantity,
          unitPricePerGram: item.unitPrice,
          lineSubtotal: item.lineSubtotal,
          taxAmount: item.taxAmount,
          lineTotal: item.lineTotal,
          paymentType: item.line.paymentType,
          paymentTerms: item.line.paymentType === "credit" ? item.line.paymentTerms : null,
          dueDate: item.line.paymentType === "credit" ? item.line.dueDate : null,
          taxTreatment: item.line.taxTreatment,
          taxRate: item.taxRate,
          generatedBatchId: `IB-${idempotencyKey}-${String(index + 1).padStart(2, "0")}`,
          updatedStockQuantity: stockBefore + item.quantity,
          previousWac,
          newWac,
          wacPriceSpike: lineWacChange > 10,
          expiryDate: item.line.expiryDate || null,
        };
      }),
    };

    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(detail));
      }
    } catch {
      // sessionStorage may be unavailable; the saved-result page falls back to a demo dataset.
    }

    return detail;
  }

  async listSaved(status?: string): Promise<SavedReceiptSummary[]> {
    const lastSaved = this.loadLastSaved();
    const receipts = lastSaved ? [lastSaved] : [];

    return receipts.filter((receipt) => !status || receipt.receiptStatus === status).map((receipt) => ({
      purchaseInvoiceId: receipt.purchaseInvoiceId,
      invoiceNumber: receipt.invoiceNumber,
      supplier: receipt.supplier,
      invoiceDate: new Date().toISOString(),
      receivedDate: new Date().toISOString(),
      backdatedDays: 0,
      status: receipt.receiptStatus,
      lineCount: receipt.lines.length,
      totalQuantity: receipt.totalQuantity,
      totalValue: receipt.totalValue,
    }));
  }

  async getSaved(id: string): Promise<SavedReceiptDetail | null> {
    const lastSaved = this.loadLastSaved();
    return lastSaved?.purchaseInvoiceId === id ? lastSaved : null;
  }

  async updateSaved(id: string, input: ReceiptEditInput): Promise<SavedReceiptDetail> {
    const lastSaved = this.loadLastSaved();
    if (!lastSaved || lastSaved.purchaseInvoiceId !== id) throw new Error("Receipt not found");
    const lines = lastSaved.lines.map((line) => {
      const edit = input.lines.find((item) => item.inventoryBatchId === line.generatedBatchId);
      if (!edit) return line;
      const lineSubtotal = edit.quantityReceived * edit.unitCost;
      const taxAmount = lineSubtotal * (line.taxRate ?? 0) / 100;
      return { ...line, quantityGrams: edit.quantityReceived, unitPricePerGram: edit.unitCost, lineSubtotal, taxAmount, lineTotal: lineSubtotal + taxAmount };
    });
    const updated = { ...lastSaved, invoiceNumber: input.invoiceNumber, invoiceDate: `${input.invoiceDate}T00:00:00.000Z`, notes: input.notes, lines };
    if (typeof window !== "undefined") sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  }

  async requestLateEdit(): Promise<void> {}

  async voidSaved(id: string): Promise<SavedReceiptDetail> {
    const lastSaved = this.loadLastSaved();
    if (!lastSaved || lastSaved.purchaseInvoiceId !== id) throw new Error("Receipt not found");
    const voided = { ...lastSaved, receiptStatus: "Voided" };
    if (typeof window !== "undefined") sessionStorage.setItem(STORAGE_KEY, JSON.stringify(voided));
    return voided;
  }

  async attachSignedReceipt(id: string): Promise<void> {
    const lastSaved = this.loadLastSaved();
    if (!lastSaved || lastSaved.purchaseInvoiceId !== id) throw new Error("Receipt not found");
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...lastSaved, signedReceiptAttachmentId: "mock-signed-receipt" }));
    }
  }

  async attachSupplierInvoice(id: string): Promise<void> {
    const lastSaved = this.loadLastSaved();
    if (!lastSaved || lastSaved.purchaseInvoiceId !== id) throw new Error("Receipt not found");
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...lastSaved, attachmentId: "mock-supplier-invoice" }));
    }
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
