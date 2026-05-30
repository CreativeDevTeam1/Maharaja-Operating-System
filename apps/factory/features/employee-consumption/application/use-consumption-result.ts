"use client";

import * as React from "react";
import type { ConsumptionResult } from "../domain/types";
import { EmployeeConsumptionService } from "./consumption-service";
import { MockEmployeeConsumptionRepository } from "../infrastructure/mock-consumption-repository";
import { demoConsumptionResult } from "../infrastructure/demo-consumption-result";

const service = new EmployeeConsumptionService(new MockEmployeeConsumptionRepository());

export function useConsumptionResult(): ConsumptionResult {
  const [result, setResult] = React.useState<ConsumptionResult>(demoConsumptionResult);

  React.useEffect(() => {
    const stored = service.loadLastResult();
    if (stored) setResult(stored);
  }, []);

  return result;
}
