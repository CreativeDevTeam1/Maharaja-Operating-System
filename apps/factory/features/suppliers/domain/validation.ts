import type { SupplierCreate } from "./types";

export type SupplierFormErrors = Partial<Record<keyof SupplierCreate | "form", string>>;

export function validateSupplierForm(values: SupplierCreate): SupplierFormErrors {
  const errors: SupplierFormErrors = {};

  if (!values.code.trim()) {
    errors.code = "Code is required.";
  }

  if (!values.name.trim()) {
    errors.name = "Name is required.";
  }

  return errors;
}
