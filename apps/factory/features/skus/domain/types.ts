export type {
  ListSkusParams,
  Sku,
  SkuCreate,
  SkuUpdate,
} from "@maharaja/api/factory";

export type SupplierOption = {
  id: string;
  name: string;
};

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
