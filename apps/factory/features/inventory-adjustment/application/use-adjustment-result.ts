"use client";

import * as React from "react";
import type { AdjustmentResult } from "../domain/types";
import { demoAdjustmentResult } from "../infrastructure/demo-adjustment-result";
import { inventoryAdjustmentService } from "../infrastructure";

export function useAdjustmentResult(): AdjustmentResult {
  const [result, setResult] = React.useState<AdjustmentResult>(demoAdjustmentResult);

  React.useEffect(() => {
    const stored = inventoryAdjustmentService.loadLastResult();
    if (stored) setResult(stored);
  }, []);

  return result;
}
