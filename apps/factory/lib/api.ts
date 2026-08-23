/**
 * Factory-app API singleton.
 *
 * Thin re-export shim that keeps the previous import shape
 * (`{ suppliersApi, skusApi, Supplier, SupplierCreate, ... }`) working while
 * the underlying implementation lives in @maharaja/api/factory.
 *
 * New code should import from "@maharaja/api/factory" directly.
 */

import { ApiClient } from "@maharaja/api/client"
import { authApi as createAuthApi, createFactoryApi } from "@maharaja/api/factory"
import {
  AUTH_ACCESS_TOKEN_STORAGE_KEY,
  AUTH_REFRESH_TOKEN_STORAGE_KEY,
  clearSessionCookie,
} from "@maharaja/auth"

import { localizeApiError } from "./backend-error-keys"

// NEXT_PUBLIC_FACTORY_API_URL must be inlined at build time by Next.
// Falls back to localhost for the dev workflow only — production builds
// should always have the env var set.
export const FACTORY_API_BASE = process.env.NEXT_PUBLIC_FACTORY_API_URL ?? "http://localhost:5087"
const AUTH_SESSION_STORAGE_KEY = "maharaja_auth_session_payload"

function getStoredToken() {
  if (typeof window === "undefined") return null
  return window.sessionStorage.getItem(AUTH_ACCESS_TOKEN_STORAGE_KEY) ?? window.localStorage.getItem(AUTH_ACCESS_TOKEN_STORAGE_KEY)
}

function clearAuthStorage() {
  if (typeof window === "undefined") return
  window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
  window.sessionStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY)
  window.sessionStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)
  window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
  window.localStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY)
  window.localStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)
  clearSessionCookie()
}

function handleUnauthorized(url?: string) {
  if (typeof window === "undefined") return
  const wasOnProtectedPage = window.location.pathname !== "/login"
  // Name the request that ended the session. A single unmocked endpoint in an E2E stub
  // set signs the page out mid-test, and the failure then surfaces as an unrelated
  // "element not found" — without this line, finding the culprit means digging a trace.
  console.warn(`[auth] signed out by 401 from ${url ?? "an unknown request"}`)
  clearAuthStorage()
  // Read by the login page to show "your session expired" guidance — otherwise a 401 mid-workflow
  // silently drops the user back on the login screen with no explanation for why they were signed out.
  if (wasOnProtectedPage) window.sessionStorage.setItem("maharaja_session_expired", "1")
  const next = `${window.location.pathname}${window.location.search}`
  const loginUrl = `/login?next=${encodeURIComponent(next)}`
  if (wasOnProtectedPage) window.location.replace(loginUrl)
}

const factoryApi = createFactoryApi({
  baseUrl: FACTORY_API_BASE,
  getToken: getStoredToken,
  onUnauthorized: handleUnauthorized,
  // Single choke point for error copy: the backend composes its messages in
  // English, so translate here rather than in each screen's catch block.
  localizeError: localizeApiError,
})

const loginClient = new ApiClient({
  baseUrl: FACTORY_API_BASE,
  onUnauthorized: () => {},
  localizeError: localizeApiError,
})

export const authApi = createAuthApi(loginClient)
export const currentUserApi = factoryApi.auth
export const attachmentsApi = factoryApi.attachments
export const attendanceApi = factoryApi.attendance
export const factoryAdminApi = factoryApi.admin
export const branchRequestsApi = factoryApi.branchRequests
export const deadLettersApi = factoryApi.deadLetters
export const employeesApi = factoryApi.employees
export const employeeConsumptionsApi = factoryApi.employeeConsumptions
export const fingerprintDevicesApi = factoryApi.fingerprintDevices
export const goodsReceiptsApi = factoryApi.goodsReceipts
export const inventoryAdjustmentsApi = factoryApi.inventoryAdjustments
export const inventoryApi = factoryApi.inventory
export const kitchenRequestsApi = factoryApi.kitchenRequests
export const kitchenStockApi = factoryApi.kitchenStock
export const kitchenTransfersApi = factoryApi.kitchenTransfers
export const locationsApi = factoryApi.locations
export const notificationsApi = factoryApi.notifications
export const productionBatchesApi = factoryApi.productionBatches
export const recipesApi = factoryApi.recipes
export const reportExportApi = factoryApi.reportExport
export const shiftAssignmentsApi = factoryApi.shiftAssignments
export const shiftsApi = factoryApi.shifts
export const suppliersApi = factoryApi.suppliers
export const skusApi = factoryApi.skus
export const usersApi = factoryApi.users
export const walletApi = factoryApi.wallet
export const factoryExpensesApi = factoryApi.factoryExpenses
export const factoryApiClient = factoryApi.client

export type {
  Sku,
  SkuCreate,
  SkuUpdate,
  Supplier,
  SupplierCreate,
  SupplierUpdate,
} from "@maharaja/api/factory"
