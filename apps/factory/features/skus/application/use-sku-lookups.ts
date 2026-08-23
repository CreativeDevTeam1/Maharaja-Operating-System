"use client";

import * as React from "react";
import type { UnitOfMeasureDefinition } from "../domain/types";
import { DEFAULT_CLASSIFICATIONS } from "../domain/types";
import { SkuLookupsService } from "./sku-service";
import { ApiSkuLookupsRepository } from "../infrastructure/api-sku-repository";

const lookupsService = new SkuLookupsService(new ApiSkuLookupsRepository());

export function useSkuLookups() {
  const [classifications, setClassifications] = React.useState<string[]>([...DEFAULT_CLASSIFICATIONS]);
  const [unitsOfMeasure, setUnitsOfMeasure] = React.useState<UnitOfMeasureDefinition[]>([]);

  React.useEffect(() => {
    let cancelled = false;

    Promise.all([lookupsService.getClassifications(), lookupsService.getUnitsOfMeasure()]).then(
      ([cls, units]) => {
        if (cancelled) return;
        setClassifications(cls);
        setUnitsOfMeasure(units);
      },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  return { classifications, unitsOfMeasure };
}
