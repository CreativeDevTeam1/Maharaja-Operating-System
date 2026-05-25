import type { ApiClient, RequestOptions } from "../clients";
import type {
  ListSkusParams,
  ListSuppliersParams,
  Sku,
  SkuCreate,
  SkuUpdate,
  Supplier,
  SupplierCreate,
  SupplierUpdate,
} from "./dto";

function qs(record: Record<string, string | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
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
    deactivate: (id: string, opts?: RequestOptions) =>
      client.delete<void>(`/api/factory/suppliers/${id}`, opts),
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
    deactivate: (id: string, opts?: RequestOptions) =>
      client.delete<void>(`/api/factory/skus/${id}`, opts),
  };
}

export type SuppliersApi = ReturnType<typeof suppliersApi>;
export type SkusApi = ReturnType<typeof skusApi>;
