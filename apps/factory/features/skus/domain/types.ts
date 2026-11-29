export type {
  ListSkusParams,
  Sku,
  SkuCategory,
  SkuCreate,
  SkuUpdate,
  UnitOfMeasureDefinition,
} from "@maharaja/api/factory";

export const MAIN_INVENTORY_CLASSIFICATIONS = ["Raw", "Consumable", "Both"] as const;
export const CREATE_SKU_CLASSIFICATIONS = MAIN_INVENTORY_CLASSIFICATIONS;

export function isMainInventoryClassification(value: string): boolean {
  return MAIN_INVENTORY_CLASSIFICATIONS.some((classification) => classification === value);
}

export const EMPTY_SKU_FORM = {
  code: "",
  nameEn: "",
  nameAr: "",
  classification: "",
  unitOfMeasure: "",
  categoryCode: "",
  deviationTolerancePercent: 10,
} as const;
