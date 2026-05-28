import type { SkuCreate } from "./types";

export type SkuFormErrors = Partial<Record<keyof SkuCreate | "form", string>>;

export function validateSkuForm(values: SkuCreate): SkuFormErrors {
  const errors: SkuFormErrors = {};

  if (!values.code.trim()) errors.code = "Code is required.";
  if (!values.nameEn.trim()) errors.nameEn = "English name is required.";
  if (!values.nameAr.trim()) errors.nameAr = "Arabic name is required.";
  if (!values.classification) errors.classification = "Classification is required.";
  if (!values.unitOfMeasure.trim()) errors.unitOfMeasure = "Unit of measure is required.";

  return errors;
}
