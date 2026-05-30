"use client";

import * as React from "react";
import type { AdjustmentResult } from "../domain/types";
import { InventoryAdjustmentService } from "./inventory-adjustment-service";
import { MockInventoryAdjustmentRepository } from "../infrastructure/mock-inventory-adjustment-repository";
import { demoAdjustmentResult } from "../infrastructure/demo-adjustment-result";

const service = new InventoryAdjustmentService(new MockInventoryAdjustmentRepository());

export function useAdjustmentResult(): AdjustmentResult {
  const [result, setResult] = React.useState<AdjustmentResult>(demoAdjustmentResult);

  React.useEffect(() => {
    const stored = service.loadLastResult();
    if (stored) setResult(stored);
  }, []);

  return result;
}
