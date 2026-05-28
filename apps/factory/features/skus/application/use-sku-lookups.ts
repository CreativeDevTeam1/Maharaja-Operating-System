"use client";

import * as React from "react";
import type { SupplierOption } from "../domain/types";
import { DEFAULT_CLASSIFICATIONS } from "../domain/types";
import { SkuLookupsService } from "./sku-service";
import { ApiSkuLookupsRepository } from "../infrastructure/api-sku-repository";

const lookupsService = new SkuLookupsService(new ApiSkuLookupsRepository());

export function useSkuLookups() {
  const [classifications, setClassifications] = React.useState<string[]>([...DEFAULT_CLASSIFICATIONS]);
  const [suppliers, setSuppliers] = React.useState<SupplierOption[]>([]);

  React.useEffect(() => {
    let cancelled = false;

    Promise.all([lookupsService.getClassifications(), lookupsService.getActiveSuppliers()]).then(
      ([cls, sups]) => {
        if (cancelled) return;
        setClassifications(cls);
        setSuppliers(sups);
      },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  return { classifications, suppliers };
}
