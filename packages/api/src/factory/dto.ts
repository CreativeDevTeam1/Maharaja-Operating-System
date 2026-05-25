import type { TimestampedEntity, BilingualName } from "../dto";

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

// ─── Common query params ─────────────────────────────────────────────────────

export type ListSuppliersParams = {
  includeInactive?: boolean;
};

export type ListSkusParams = {
  includeInactive?: boolean;
  classification?: string;
};
