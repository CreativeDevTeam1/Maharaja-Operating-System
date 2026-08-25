export type PaymentType = "cash" | "credit";
export type PaymentTerms = "net-30" | "net-60" | "custom";
export type TaxTreatment = "taxable" | "zero-rated" | "exempt";

export type FinancialPushStatus = "Pushed" | "Queued" | "Queued retry";

export type SupplierOption = {
  id: string;
  name: string;
  isActive: boolean;
};

export type SkuOption = {
  id: string;
  code: string;
  name: string;
  unitOfMeasure: string;
  nameEn?: string;
  nameAr?: string;
  isActive: boolean;
  perishable: boolean;
  currentWac: number;
  currentStock: number;
};

export type ReceivingLocationOption = {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  isDefault: boolean;
};

export type ReceiptLookups = {
  suppliers: SupplierOption[];
  skus: SkuOption[];
  receivingLocations: ReceivingLocationOption[];
  duplicateInvoiceNumbers: string[];
};

export type ReceiptLineInput = {
  id: string;
  skuId: string;
  quantityGrams: string;
  unitPrice: string;
  expiryDate: string;
  perishable: boolean;
  paymentType: PaymentType;
  paymentTerms: PaymentTerms;
  dueDate: string;
  taxTreatment: TaxTreatment;
  taxRate: string;
};

export type ReceiptAttachment = {
  name: string;
  size: number;
  file: File;
};

export type ReceiptDraft = {
  supplierId: string;
  locationId: string;
  /** Supplier's own invoice number. Blank lets the backend generate a GRN-… reference. */
  invoiceNumber: string;
  invoiceDate: string;
  attachment: ReceiptAttachment | null;
  attachmentError: string | null;
  lines: ReceiptLineInput[];
};

export type SavedReceiptLine = {
  skuCode: string;
  skuName: string;
  unitOfMeasure: string;
  quantityGrams: number;
  unitPricePerGram: number;
  lineSubtotal: number;
  taxAmount: number;
  lineTotal: number;
  paymentType: PaymentType | null;
  paymentTerms: PaymentTerms | null;
  dueDate: string | null;
  taxTreatment: TaxTreatment | null;
  taxRate: number | null;
  generatedBatchId: string;
  /** Null when the API cannot report it (reading a stored receipt back). */
  updatedStockQuantity: number | null;
  previousWac: number | null;
  newWac: number | null;
  wacPriceSpike: boolean;
  expiryDate: string | null;
};

export type SavedReceiptDetail = {
  receiptStatus: string;
  supplier: string;
  invoiceNumber: string;
  uploadedInvoiceAttachment: string;
  attachmentId: string | null;
  signedReceiptAttachmentId: string | null;
  purchaseInvoiceId: string;
  invoiceDate: string;
  notes: string | null;
  receivedDate: string;
  backdatedDays: number;
  financialPushStatus: FinancialPushStatus;
  auditReference: string;
  totalQuantity: number;
  totalValue: number;
  lines: SavedReceiptLine[];
};

export type ReceiptEditInput = {
  invoiceNumber: string;
  invoiceDate: string;
  notes: string | null;
  reason?: string | null;
  lines: Array<{ inventoryBatchId: string; quantityReceived: number; unitCost: number }>;
};

export type SavedReceiptSummary = {
  purchaseInvoiceId: string;
  invoiceNumber: string;
  supplier: string;
  invoiceDate: string;
  receivedDate: string;
  backdatedDays: number;
  status: string;
  lineCount: number;
  totalQuantity: number;
  totalValue: number;
};

export const LINE_ERROR_KEYS = [
  "SKU required",
  "Inactive SKU",
  "Quantity must be greater than zero",
  "Unit price must be greater than zero",
  "Expiry required",
  "Due date required for credit",
  "Tax rate must be between 0 and 100",
] as const;
export type LineErrorKey = (typeof LINE_ERROR_KEYS)[number];

export const BLOCKING_ERROR_KEYS = [
  "Missing invoice attachment",
  "Expiry missing for perishable SKU",
  "Invalid supplier/SKU",
  "Quantity less than or equal to zero",
  "Upload failure",
  "Finance export failure warning",
  "Invalid receipt line",
] as const;
export type BlockingErrorKey = (typeof BLOCKING_ERROR_KEYS)[number];
