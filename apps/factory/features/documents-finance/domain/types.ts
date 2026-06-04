export type FinancePushStatus = "Pushed" | "Pending" | "Failed" | "Not applicable";

export type DocumentFinanceTab = "invoices" | "vouchers" | "movements" | "ledgers" | "push-log";

export type DocStatus =
  | "Draft"
  | "Posted"
  | "Paid"
  | "Partially paid"
  | "Overdue"
  | "Open"
  | "Closed"
  | "Reconciled"
  | "Open balance"
  | "Variance";

export type PurchaseInvoice = {
  invoiceId: string;
  invoiceNumber: string;
  supplier: string;
  invoiceType: "Standard" | "Credit Note" | "Debit Note";
  taxStatus: "Taxable 15%" | "Zero-rated" | "Exempt";
  paymentTerms: "Net 7" | "Net 14" | "Net 30" | "Net 60" | "On delivery";
  documentDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  paymentStatus: "Unpaid" | "Partially paid" | "Paid" | "Overdue";
  status: DocStatus;
  financePushStatus: FinancePushStatus;
  attachment: string | null;
  attachmentId?: string | null;
  linkedDeadLetterId?: string | null;
  linkedGoodsReceipt: string;
  movementSummary: string;
};

export type TransferVoucher = {
  voucherId: string;
  voucherNumber: string;
  sourceLocation: string;
  destinationLocation: string;
  stockMovementIds: string[];
  totalAmount: number;
  documentDate: string;
  movementSummary: string;
  status: DocStatus;
  financePushStatus: FinancePushStatus;
  linkedDeadLetterId?: string | null;
  reason: "Kitchen Dispatch" | "Branch Dispatch" | "Employee Consumption" | "Adjustment";
};

export type StockMovement = {
  movementId: string;
  movementType: "GOODS_RECEIPT" | "KITCHEN_DISPATCH" | "BRANCH_DISPATCH" | "EMPLOYEE_CONSUMPTION" | "ADJUSTMENT";
  sku: string;
  batchId: string | null;
  quantityGrams: number;
  fromLocation: string;
  toLocation: string;
  unitCost: number;
  totalCost: number;
  createdAt: string;
  linkedDocument: string;
  linkedDocumentHref: string;
  status: DocStatus;
};

export type DeliveryLedger = {
  ledgerId: string;
  requestId: string;
  destination: string;
  classification: "Kitchen" | "Branch";
  approvedQuantityGrams: number;
  dispatchedQuantityGrams: number;
  receivedQuantityGrams: number;
  remainingBalanceGrams: number;
  status: DocStatus;
  lastUpdate: string;
};

export type FinanceExportLog = {
  logId: string;
  recordType: "PurchaseInvoice" | "TransferVoucher" | "StockMovement";
  recordId: string;
  pushStatus: "Success" | "Failed";
  retryCount: number;
  errorMessage: string | null;
  pushedAt: string;
  amount: number;
  linkedHref: string;
  deadLetterId?: string | null;
};

export type DocumentsFinanceData = {
  purchaseInvoices: PurchaseInvoice[];
  transferVouchers: TransferVoucher[];
  stockMovements: StockMovement[];
  deliveryLedgers: DeliveryLedger[];
  financialPushLogs: FinanceExportLog[];
};
