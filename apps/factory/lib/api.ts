/**
 * Factory-app API singleton.
 *
 * Thin re-export shim that keeps the previous import shape
 * (`{ suppliersApi, skusApi, Supplier, SupplierCreate, ... }`) working while
 * the underlying implementation lives in @maharaja/api/factory.
 *
 * New code should import from "@maharaja/api/factory" directly.
 */

import { createFactoryApi } from "@maharaja/api/factory"
import { AUTH_ACCESS_TOKEN_STORAGE_KEY } from "@maharaja/auth"

// NEXT_PUBLIC_FACTORY_API_URL must be inlined at build time by Next.
// Falls back to localhost for the dev workflow only — production builds
// should always have the env var set.
export const FACTORY_API_BASE = process.env.NEXT_PUBLIC_FACTORY_API_URL ?? "http://localhost:5087"

const factoryApi = createFactoryApi({
  baseUrl: FACTORY_API_BASE,
  getToken: () => {
    if (typeof window === "undefined") return null
    return sessionStorage.getItem(AUTH_ACCESS_TOKEN_STORAGE_KEY)
  },
})

export const suppliersApi = factoryApi.suppliers
export const skusApi = factoryApi.skus

export type {
  Sku,
  SkuCreate,
  SkuUpdate,
  Supplier,
  SupplierCreate,
  SupplierUpdate,
} from "@maharaja/api/factory"
