export type {
  ListSuppliersParams,
  Supplier,
  SupplierCreate,
  SupplierUpdate,
} from "@maharaja/api/factory";

export const EMPTY_SUPPLIER_FORM = {
  code: "",
  name: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
} as const;
