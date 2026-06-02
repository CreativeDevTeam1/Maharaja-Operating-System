import type { ApiClient, RequestOptions } from "../clients";
import type {
  BranchRequestResponse,
  CurrentStockParams,
  CurrentStockResponse,
  FactoryLoginRequest,
  FactoryLoginResponse,
  FefoPickListResponse,
  GoodsReceiptDetailResponse,
  GoodsReceiptRequest,
  GoodsReceiptResponse,
  KitchenRequestResponse,
  ListBranchRequestsParams,
  ListKitchenRequestsParams,
  ListGoodsReceiptsParams,
  ListSkusParams,
  ListSuppliersParams,
  Sku,
  SkuCreate,
  SkuStatusUpdate,
  SkuUpdate,
  Supplier,
  SupplierCreate,
  SupplierStatusUpdate,
  SupplierUpdate,
} from "./dto";

function qs(record: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

/**
 * Factory Auth API.
 */
export function authApi(client: ApiClient) {
  return {
    login: (body: FactoryLoginRequest) =>
      client.post<FactoryLoginResponse>("/api/factory/auth/login", body),
  };
}

/**
 * Factory Suppliers API.
 *
 * Every mutation accepts a `RequestOptions` argument so callers can supply an
 * explicit `idempotencyKey` when retrying — the client otherwise generates a
 * fresh UUID per call.
 */
export function suppliersApi(client: ApiClient) {
  return {
    list: (params: ListSuppliersParams = {}) =>
      client.get<Supplier[]>(
        `/api/factory/suppliers${qs({ includeInactive: params.includeInactive })}`,
      ),
    get: (id: string) => client.get<Supplier>(`/api/factory/suppliers/${id}`),
    create: (body: SupplierCreate, opts?: RequestOptions) =>
      client.post<Supplier>("/api/factory/suppliers", body, opts),
    update: (id: string, body: SupplierUpdate, opts?: RequestOptions) =>
      client.put<Supplier>(`/api/factory/suppliers/${id}`, body, opts),
    updateStatus: (id: string, body: SupplierStatusUpdate, opts?: RequestOptions) =>
      client.put<Supplier>(`/api/factory/suppliers/${id}/status`, body, opts),
    deactivate: (id: string, opts?: RequestOptions) =>
      client.put<Supplier>(`/api/factory/suppliers/${id}/status`, { isActive: false }, opts),
  };
}

/**
 * Factory SKUs API. Same idempotency contract as suppliers.
 */
export function skusApi(client: ApiClient) {
  return {
    classifications: () =>
      client.get<string[]>("/api/factory/skus/classifications"),
    list: (params: ListSkusParams = {}) =>
      client.get<Sku[]>(
        `/api/factory/skus${qs({
          includeInactive: params.includeInactive,
          classification: params.classification,
        })}`,
      ),
    get: (id: string) => client.get<Sku>(`/api/factory/skus/${id}`),
    create: (body: SkuCreate, opts?: RequestOptions) =>
      client.post<Sku>("/api/factory/skus", body, opts),
    update: (id: string, body: SkuUpdate, opts?: RequestOptions) =>
      client.put<Sku>(`/api/factory/skus/${id}`, body, opts),
    updateStatus: (id: string, body: SkuStatusUpdate, opts?: RequestOptions) =>
      client.put<Sku>(`/api/factory/skus/${id}/status`, body, opts),
    deactivate: (id: string, opts?: RequestOptions) =>
      client.put<Sku>(`/api/factory/skus/${id}/status`, { isActive: false }, opts),
  };
}

/**
 * Factory Inventory API.
 */
export function inventoryApi(client: ApiClient) {
  return {
    currentStock: (params: CurrentStockParams = {}) =>
      client.get<CurrentStockResponse[]>(
        `/api/factory/inventory/current-stock${qs({ skuId: params.skuId, locationId: params.locationId })}`,
      ),
  };
}

/**
 * Kitchen request workflow API.
 */
export function kitchenRequestsApi(client: ApiClient) {
  return {
    list: (params: ListKitchenRequestsParams = {}) =>
      client.get<KitchenRequestResponse[]>(
        `/api/factory/kitchen/requests${qs({
          status: params.status,
          requesterId: params.requesterId,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    pickList: (id: string) => client.get<FefoPickListResponse>(`/api/factory/kitchen/requests/${id}/pick-list`),
    dispatch: (id: string) => client.post<KitchenRequestResponse>(`/api/factory/kitchen/requests/${id}/dispatch`, {}),
  };
}

/**
 * Branch request workflow API.
 */
export function branchRequestsApi(client: ApiClient) {
  return {
    list: (params: ListBranchRequestsParams = {}) =>
      client.get<BranchRequestResponse[]>(
        `/api/factory/branch-requests${qs({
          status: params.status,
          branchLocationId: params.branchLocationId,
          externalRequestNumber: params.externalRequestNumber,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    get: (id: string) => client.get<BranchRequestResponse>(`/api/factory/branch-requests/${id}`),
    pickList: (id: string) => client.get<FefoPickListResponse>(`/api/factory/branch-requests/${id}/pick-list`),
    dispatch: (id: string) => client.post<BranchRequestResponse>(`/api/factory/branch-requests/${id}/dispatch`, {}),
  };
}

/**
 * Factory Goods Receipts API.
 */
export function goodsReceiptsApi(client: ApiClient) {
  return {
    list: (params: ListGoodsReceiptsParams = {}) =>
      client.get<GoodsReceiptDetailResponse[]>(
        `/api/factory/goods-receipts${qs({
          status: params.status,
          supplierId: params.supplierId,
          invoiceNumber: params.invoiceNumber,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    get: (id: string) =>
      client.get<GoodsReceiptDetailResponse>(`/api/factory/goods-receipts/${id}`),
    record: (body: GoodsReceiptRequest, opts?: RequestOptions) =>
      client.post<GoodsReceiptResponse>("/api/factory/goods-receipts", body, opts),
  };
}

export type SuppliersApi = ReturnType<typeof suppliersApi>;
export type SkusApi = ReturnType<typeof skusApi>;
export type AuthApi = ReturnType<typeof authApi>;
export type BranchRequestsApi = ReturnType<typeof branchRequestsApi>;
export type InventoryApi = ReturnType<typeof inventoryApi>;
export type KitchenRequestsApi = ReturnType<typeof kitchenRequestsApi>;
export type GoodsReceiptsApi = ReturnType<typeof goodsReceiptsApi>;
