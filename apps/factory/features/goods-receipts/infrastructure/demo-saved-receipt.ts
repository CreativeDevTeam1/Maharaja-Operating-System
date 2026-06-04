import type { SavedReceiptDetail } from "../domain/types";

export const demoSavedReceipt: SavedReceiptDetail = {
  receiptStatus: "Saved",
  supplier: "Al-Noor Trading",
  invoiceNumber: "INV-NEW-001",
  invoiceType: "Cash with tax",
  paymentTerms: "Net 30",
  dueDate: null,
  uploadedInvoiceAttachment: "supplier-invoice.pdf - 184 KB",
  attachmentId: null,
  purchaseInvoiceId: "PI-2026-DEMO",
  financialPushStatus: "Pushed",
  auditReference: "AUD-DEMO-10422",
  totalQuantity: 12_000,
  totalValue: 1_212,
  lines: [
    {
      skuCode: "RAW-014",
      skuName: "Heavy Cream",
      quantityGrams: 12_000,
      unitPricePerGram: 0.101,
      lineTotal: 1_212,
      generatedBatchId: "IB-DEMO-01",
      updatedStockQuantity: 76_000,
      previousWac: 0.095,
      newWac: 0.096,
      wacPriceSpike: false,
      expiryDate: "2026-06-20",
    },
  ],
};
