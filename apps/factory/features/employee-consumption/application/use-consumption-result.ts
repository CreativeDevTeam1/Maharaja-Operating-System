"use client";

import * as React from "react";
import type { ConsumptionResult } from "../domain/types";
import { demoConsumptionResult } from "../infrastructure/demo-consumption-result";
import { employeeConsumptionService } from "../infrastructure";

export function useConsumptionResult(): ConsumptionResult {
  const [result, setResult] = React.useState<ConsumptionResult>(demoConsumptionResult);

  React.useEffect(() => {
    const stored = employeeConsumptionService.loadLastResult();
    if (stored) setResult(stored);
  }, []);

  return result;
}
