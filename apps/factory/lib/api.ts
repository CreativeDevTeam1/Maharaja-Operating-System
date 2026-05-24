const BASE = "http://localhost:5000"

function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("maharaja_token")
}

function makeHeaders(mutating = false): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" }
  const token = getToken()
  if (token) h["Authorization"] = `Bearer ${token}`
  if (mutating) h["Idempotency-Key"] = crypto.randomUUID()
  return h
}

async function request<T = void>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init)
  if (res.status === 401) {
    if (typeof window !== "undefined") window.location.href = "/login"
    throw new Error("Unauthorized")
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.message ?? `Request failed (${res.status})`)
  }
  const ct = res.headers.get("content-type") ?? ""
  if (res.status === 204 || !ct.includes("application/json")) return undefined as T
  return res.json()
}

// ─── Suppliers ────────────────────────────────────────────────────────────────

export type Supplier = {
  id: string
  code: string
  name: string
  contactPerson: string
  phone: string
  email: string
  address: string
  isActive: boolean
  createdAtUtc: string
  updatedAtUtc: string
}

export type SupplierCreate = {
  code: string
  name: string
  contactPerson: string
  phone: string
  email: string
  address: string
}

export type SupplierUpdate = Omit<SupplierCreate, "code">

export const suppliersApi = {
  list: (includeInactive = false) =>
    request<Supplier[]>(`/api/factory/suppliers?includeInactive=${includeInactive}`, {
      headers: makeHeaders(),
    }),
  get: (id: string) =>
    request<Supplier>(`/api/factory/suppliers/${id}`, { headers: makeHeaders() }),
  create: (body: SupplierCreate) =>
    request<Supplier>("/api/factory/suppliers", {
      method: "POST",
      headers: makeHeaders(true),
      body: JSON.stringify(body),
    }),
  update: (id: string, body: SupplierUpdate) =>
    request<Supplier>(`/api/factory/suppliers/${id}`, {
      method: "PUT",
      headers: makeHeaders(true),
      body: JSON.stringify(body),
    }),
  deactivate: (id: string) =>
    request<void>(`/api/factory/suppliers/${id}`, {
      method: "DELETE",
      headers: makeHeaders(true),
    }),
}

// ─── SKUs ─────────────────────────────────────────────────────────────────────

export type Sku = {
  id: string
  code: string
  nameEn: string
  nameAr: string
  classification: string
  unitOfMeasure: string
  supplierId: string | null
  supplierName: string | null
  isActive: boolean
  createdAtUtc: string
  updatedAtUtc: string
}

export type SkuCreate = {
  code: string
  nameEn: string
  nameAr: string
  classification: string
  unitOfMeasure: string
  supplierId: string | null
}

export type SkuUpdate = {
  nameEn: string
  nameAr: string
  unitOfMeasure: string
  supplierId: string | null
}

export const skusApi = {
  classifications: () =>
    request<string[]>("/api/factory/skus/classifications", { headers: makeHeaders() }),
  list: (params?: { includeInactive?: boolean; classification?: string }) => {
    const q = new URLSearchParams()
    if (params?.includeInactive) q.set("includeInactive", "true")
    if (params?.classification) q.set("classification", params.classification)
    const qs = q.toString()
    return request<Sku[]>(`/api/factory/skus${qs ? `?${qs}` : ""}`, { headers: makeHeaders() })
  },
  get: (id: string) =>
    request<Sku>(`/api/factory/skus/${id}`, { headers: makeHeaders() }),
  create: (body: SkuCreate) =>
    request<Sku>("/api/factory/skus", {
      method: "POST",
      headers: makeHeaders(true),
      body: JSON.stringify(body),
    }),
  update: (id: string, body: SkuUpdate) =>
    request<Sku>(`/api/factory/skus/${id}`, {
      method: "PUT",
      headers: makeHeaders(true),
      body: JSON.stringify(body),
    }),
  deactivate: (id: string) =>
    request<void>(`/api/factory/skus/${id}`, {
      method: "DELETE",
      headers: makeHeaders(true),
    }),
}
