import { CREATE_SKU_CLASSIFICATIONS, type SkuCreate } from "./types";

export type SkuFormErrors = Partial<Record<keyof SkuCreate | "form", string>>;

export function validateSkuForm(
  values: SkuCreate,
  allowedUnits: readonly string[] = [],
  allowedClassifications: readonly string[] = CREATE_SKU_CLASSIFICATIONS,
): SkuFormErrors {
  const errors: SkuFormErrors = {};

  if (!values.code.trim()) errors.code = "Code is required.";
  if (!values.nameEn.trim()) errors.nameEn = "English name is required.";
  if (!values.nameAr.trim()) errors.nameAr = "Arabic name is required.";
  if (!values.classification) errors.classification = "Classification is required.";
  else if (allowedClassifications.length > 0 && !allowedClassifications.includes(values.classification)) {
    errors.classification = "Classification must be Raw, Consumable, or Both.";
  }
  if (!values.unitOfMeasure.trim()) errors.unitOfMeasure = "Unit of measure is required.";
  else if (allowedUnits.length > 0 && !allowedUnits.includes(values.unitOfMeasure)) {
    errors.unitOfMeasure = `Unit of measure must be one of: ${allowedUnits.join(", ")}.`;
  }
  if (
    values.deviationTolerancePercent !== undefined
    && (values.deviationTolerancePercent < 0 || values.deviationTolerancePercent > 100)
  ) {
    errors.deviationTolerancePercent = "Deviation tolerance must be between 0% and 100%.";
  }

  return errors;
}
