"use client";

import * as React from "react";
import type { UnitOfMeasureDefinition } from "../domain/types";
import { SkuLookupsService } from "./sku-service";
import { ApiSkuLookupsRepository } from "../infrastructure/api-sku-repository";

const lookupsService = new SkuLookupsService(new ApiSkuLookupsRepository());

export function useSkuLookups() {
  const [unitsOfMeasure, setUnitsOfMeasure] = React.useState<UnitOfMeasureDefinition[]>([]);

  React.useEffect(() => {
    let cancelled = false;

    lookupsService.getUnitsOfMeasure().then(
      (units) => {
        if (cancelled) return;
        setUnitsOfMeasure(units);
      },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  return { unitsOfMeasure };
}
