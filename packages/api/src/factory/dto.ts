import type { TimestampedEntity, BilingualName } from "../dto";

// ─── Auth ───────────────────────────────────────────────────────────────────

export type FactoryLoginRequest = {
  username: string;
  password: string;
};

export type FactoryLoginResponse = {
  token: string;
  username: string;
  role: string;
  permissions: string[];
  expiresAtUtc: string;
};

// ─── Suppliers ───────────────────────────────────────────────────────────────

export type Supplier = TimestampedEntity & {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  isActive: boolean;
};

export type SupplierCreate = {
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
};

export type SupplierUpdate = Omit<SupplierCreate, "code">;

export type SupplierStatusUpdate = {
  isActive: boolean;
};

// ─── SKUs ────────────────────────────────────────────────────────────────────

export type Sku = TimestampedEntity &
  BilingualName & {
    id: string;
    code: string;
    classification: string;
    unitOfMeasure: string;
    supplierId: string | null;
    supplierName: string | null;
    isActive: boolean;
  };

export type SkuCreate = BilingualName & {
  code: string;
  classification: string;
  unitOfMeasure: string;
  supplierId: string | null;
};

export type SkuUpdate = BilingualName & {
  unitOfMeasure: string;
  supplierId: string | null;
};

export type SkuStatusUpdate = {
  isActive: boolean;
};

// ─── Inventory ───────────────────────────────────────────────────────────────

export type CurrentStockResponse = {
  skuId: string;
  skuCode: string;
  skuNameEn: string;
  locationId: string;
  locationCode: string;
  quantityG: number;
  currentWacPerG: number;
  stockValue: number;
};

export type CurrentStockParams = {
  skuId?: string;
  locationId?: string;
};

// ─── Kitchen dispatch / FEFO ───────────────────────────────────────────────

export type FefoPickListResponse = {
  requestId: string;
  lines: FefoPickListLineResponse[];
};

export type FefoPickListLineResponse = {
  lineId: string;
  skuId: string;
  sourceLocationId: string;
  requestedQtyG: number;
  approvedQtyG: number;
  batches: FefoPickListBatchResponse[];
};

export type FefoPickListBatchResponse = {
  batchId: string;
  availableQtyG: number;
  pickedQtyG: number;
  expiryDate: string | null;
  unitCostPerG: number;
  receivedAt: string;
};

export type KitchenRequestResponse = {
  id: string;
  status: string;
  requestedByUserId: string;
  submittedAt: string;
  approvedByUserId: string | null;
  approvedAt: string | null;
  dispatchedAt: string | null;
  receivedAt: string | null;
  dispatchVoucherId: string | null;
  rejectionReason: string | null;
  lines: KitchenRequestLineResponse[];
};

export type KitchenRequestLineResponse = {
  id: string;
  itemId: string;
  requestedQtyG: number;
  approvedQtyG?: number;
  needByDate: string;
};

export type ListKitchenRequestsParams = {
  status?: string;
  requesterId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

// ─── Branch dispatch / FEFO ────────────────────────────────────────────────

export type BranchRequestResponse = {
  id: string;
  branchLocationId: string;
  externalRequestNumber: string | null;
  status: string;
  submittedByUserId: string;
  submittedAt: string;
  approvedByUserId: string | null;
  approvedAt: string | null;
  dispatchedAt: string | null;
  receivedAt: string | null;
  dispatchVoucherId: string | null;
  rejectionReason: string | null;
  lines: BranchRequestLineResponse[];
};

export type BranchRequestLineResponse = {
  id: string;
  skuId: string;
  sourceLocationId: string;
  requestedQtyG: number;
  approvedQtyG: number;
  dispatchedQtyG: number;
  receivedQtyG: number;
  needByDate: string;
};

export type ListBranchRequestsParams = {
  status?: string;
  branchLocationId?: string;
  externalRequestNumber?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

// ─── Goods Receipts ──────────────────────────────────────────────────────────

export type GoodsReceiptRequest = {
  invoiceNumber: string;
  supplierId: string;
  locationId: string;
  invoiceDate: string;
  vatRate: number;
  notes?: string | null;
  lines: GoodsReceiptLineRequest[];
  attachmentId?: string | null;
};

export type GoodsReceiptLineRequest = {
  skuId: string;
  quantityReceived: number;
  unitCost: number;
  expiryDate?: string | null;
};

export type GoodsReceiptResponse = {
  purchaseInvoiceId: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  receivedDateUtc: string;
  subtotal: number;
  vatAmount: number;
  totalAmount: number;
  lines: GoodsReceiptLineResponse[];
};

export type GoodsReceiptDetailResponse = GoodsReceiptResponse & {
  invoiceDate: string;
  status: string;
  vatRate: number;
  notes: string | null;
};

export type GoodsReceiptLineResponse = {
  skuId: string;
  skuCode: string;
  skuName: string;
  quantityReceived: number;
  unitCost: number;
  totalAmount: number;
  inventoryBatchId: string;
  expiryDate?: string | null;
};

export type ListGoodsReceiptsParams = {
  status?: string;
  supplierId?: string;
  invoiceNumber?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

// ─── Common query params ─────────────────────────────────────────────────────

export type ListSuppliersParams = {
  includeInactive?: boolean;
};

export type ListSkusParams = {
  includeInactive?: boolean;
  classification?: string;
};
