export type {
  ListSkusParams,
  Sku,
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
  supplierId: null,
  deviationTolerancePercent: 10,
} as const;

export const DEFAULT_CLASSIFICATIONS = ["Distribution", "Production", "DistributionProduction"] as const;
