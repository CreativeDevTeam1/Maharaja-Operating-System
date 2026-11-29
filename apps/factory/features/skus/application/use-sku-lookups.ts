"use client";

import { useQuery } from "@tanstack/react-query";
import { SkuLookupsService } from "./sku-service";
import { ApiSkuLookupsRepository } from "../infrastructure/api-sku-repository";

const lookupsService = new SkuLookupsService(new ApiSkuLookupsRepository());

export function useSkuLookups() {
  const query = useQuery({
    queryKey: ["sku-units-of-measure"],
    queryFn: () => lookupsService.getUnitsOfMeasure(),
  });

  const categories = useQuery({
    queryKey: ["sku-categories"],
    queryFn: () => lookupsService.getCategories(),
  });

  return { unitsOfMeasure: query.data ?? [], categories: categories.data ?? [] };
}
