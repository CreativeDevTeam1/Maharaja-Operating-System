export type Bilingual = { en: string; ar: string };

export type LanguageCode = "en" | "ar";

export type GoodsReceiptStatus = "open" | "partial" | "complete";

export type GoodsReceiptLine = {
  ref: string;
  supplier: Bilingual;
  lines: number;
  status: GoodsReceiptStatus;
  age: string;
};

export type InvoiceUploadStatus = {
  ref: string;
  supplier: Bilingual;
  uploaded: boolean;
};

export type WacUpdate = {
  sku: Bilingual;
  previousWac: string;
  currentWac: string;
  delta: string;
};

export type FinancePushStatus = "pushed" | "failed" | "pending";

export type FinancePushEntry = {
  ref: string;
  party: Bilingual;
  amount: string;
  status: FinancePushStatus;
};

export type KitchenApprovedRequest = {
  ref: string;
  station: Bilingual;
  lines: number;
  age: string;
  aged: boolean;
};

export type KitchenPartialFulfillment = {
  ref: string;
  station: Bilingual;
  issued: string;
  total: string;
  missing: Bilingual;
};

export type KitchenPendingDispatch = {
  ref: string;
  station: Bilingual;
  lines: number;
  approved: Bilingual;
};

export type LedgerTone = "warning" | "success";

export type KitchenDeliveryLedger = {
  ref: string;
  station: Bilingual;
  balance: Bilingual;
  tone: LedgerTone;
};

export type BranchApprovedLine = {
  ref: string;
  branch: Bilingual;
  lines: number;
  approved: Bilingual;
};

export type BranchDispatchTone = "success" | "warning";

export type BranchDispatchQty = {
  ref: string;
  branch: Bilingual;
  approved: string;
  dispatched: string;
  variance: string;
  tone: BranchDispatchTone;
};

export type BranchConfirmation = {
  ref: string;
  branch: Bilingual;
  confirmed: boolean;
  note: Bilingual;
};

export type EmployeeRecordStatus = "approved" | "pending" | "rejected";

export type EmployeeTodaysRecord = {
  employee: Bilingual;
  sku: Bilingual;
  grams: string;
  status: EmployeeRecordStatus;
};

export type EmployeePendingApproval = {
  employee: Bilingual;
  sku: Bilingual;
  grams: string;
  submitted: string;
};

export type EmployeeApprovedToday = {
  employee: Bilingual;
  sku: Bilingual;
  grams: string;
};

export type ConsumptionTotalTone = "default" | "success" | "warning" | "danger";

export type EmployeeConsumptionTotal = {
  label: Bilingual;
  value: string;
  tone: ConsumptionTotalTone;
};

export type AdjustmentTone = "info" | "warning" | "danger";

export type AdjustmentPendingRow = {
  ref: string;
  type: Bilingual;
  description: Bilingual;
  qty: string;
  tone: AdjustmentTone;
};

export type AdjustmentApprovedRow = {
  ref: string;
  type: Bilingual;
  description: Bilingual;
  qty: string;
  approvedBy: string;
};

export type AdjustmentRejectedRow = {
  ref: string;
  type: Bilingual;
  description: Bilingual;
  qty: string;
  reason: Bilingual;
};

export type LowStockItem = {
  name: Bilingual;
  value: string;
  reorder: string;
};

export type ExpiryTone = "danger" | "warning";

export type ExpiryItem = {
  name: Bilingual;
  remaining: Bilingual;
  tone: ExpiryTone;
  units: string;
};

export type WacSpikeItem = {
  name: Bilingual;
  delta: string;
  previousWac: string;
};

export type DeliveryException = {
  ref: string;
  party: Bilingual;
  age: string;
  lines: string;
  note: Bilingual;
};

export type FinancePushFailure = {
  ref: string;
  party: Bilingual;
  amount: string;
  failureNote: Bilingual;
};

export type TransferVoucherStatus = "issued" | "pending";

export type TransferVoucher = {
  ref: string;
  branch: Bilingual;
  lines: number;
  status: TransferVoucherStatus;
};

export type StockMovementTone = "default" | "success" | "info" | "warning" | "danger";

export type StockMovementStat = {
  label: Bilingual;
  value: string;
  tone: StockMovementTone;
};

export type DeliveryLedgerEntry = {
  ref: string;
  party: Bilingual;
  open: boolean;
  entries: number;
};

export type FinancialPushLogTone = "default" | "success" | "warning" | "danger";

export type FinancialPushLogStat = {
  label: Bilingual;
  value: string;
  tone: FinancialPushLogTone;
};

export type GoodsReceivingSlice = {
  receiptLines: GoodsReceiptLine[];
  invoiceUploads: InvoiceUploadStatus[];
  wacUpdates: WacUpdate[];
  financePush: FinancePushEntry[];
};

export type KitchenDispatchSlice = {
  approved: KitchenApprovedRequest[];
  partial: KitchenPartialFulfillment[];
  pending: KitchenPendingDispatch[];
  deliveryLedger: KitchenDeliveryLedger[];
};

export type BranchDistributionSlice = {
  gmApproved: BranchApprovedLine[];
  dispatchQty: BranchDispatchQty[];
  confirmation: BranchConfirmation[];
};

export type EmployeeConsumptionSlice = {
  todays: EmployeeTodaysRecord[];
  pendingGm: EmployeePendingApproval[];
  approvedToday: EmployeeApprovedToday[];
  totals: EmployeeConsumptionTotal[];
};

export type InventoryAdjustmentsSlice = {
  pending: AdjustmentPendingRow[];
  approvedWeek: AdjustmentApprovedRow[];
  rejectedWeek: AdjustmentRejectedRow[];
};

export type AlertsSlice = {
  lowStock: LowStockItem[];
  expiry: ExpiryItem[];
  wacSpikes: WacSpikeItem[];
  deliveryExceptions: DeliveryException[];
  financeFailures: FinancePushFailure[];
};

export type CurrentStockItem = {
  skuId: string;
  skuCode: string;
  skuName: Bilingual;
  classification: string;
  locationId: string;
  locationCode: string;
  quantityG: number;
  quantity: number;
  unitOfMeasure: string;
  currentWacPerG: number;
  currentWacPerUnit: number;
  stockValue: number;
  earliestExpiry: string | null;
  categoryCode?: string | null;
  categoryName?: string | null;
  /** The SKU's reorder level in base units; null when none is set. */
  lowStockThresholdG?: number | null;
};

export function isLowStock(row: CurrentStockItem): boolean {
  return row.lowStockThresholdG != null && row.quantityG <= row.lowStockThresholdG;
}

/** How much to order to get back up to the reorder level. */
export function quantityToOrder(row: CurrentStockItem): number {
  return Math.max(0, (row.lowStockThresholdG ?? 0) - row.quantityG);
}

export type DocumentsSlice = {
  purchaseInvoices: FinancePushEntry[];
  transferVouchers: TransferVoucher[];
  stockMovements: StockMovementStat[];
  deliveryLedgers: DeliveryLedgerEntry[];
  financialPushLog: FinancialPushLogStat[];
};

export type InventoryWorkspaceOverview = {
  urgentCount: number;
  pendingCount: number;
  goodsReceiving: GoodsReceivingSlice;
  kitchenDispatch: KitchenDispatchSlice;
  branchDistribution: BranchDistributionSlice;
  employeeConsumption: EmployeeConsumptionSlice;
  inventoryAdjustments: InventoryAdjustmentsSlice;
  currentStock: CurrentStockItem[];
  alerts: AlertsSlice;
  documents: DocumentsSlice;
};

export function pickLanguage(value: Bilingual, language: LanguageCode): string {
  return language === "ar" ? value.ar : value.en;
}
