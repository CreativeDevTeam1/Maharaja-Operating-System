"use client";

import * as React from "react";
import type { DispatchResult } from "../domain/types";
import { KitchenDispatchService } from "./kitchen-dispatch-service";
import { MockKitchenDispatchRepository } from "../infrastructure/mock-kitchen-dispatch-repository";
import { demoDispatchResult } from "../infrastructure/demo-dispatch-result";

const kitchenDispatchService = new KitchenDispatchService(new MockKitchenDispatchRepository());

export function useDispatchResult(): DispatchResult {
  const [result, setResult] = React.useState<DispatchResult>(demoDispatchResult);

  React.useEffect(() => {
    const stored = kitchenDispatchService.loadLastResult();
    if (stored) setResult(stored);
  }, []);

  return result;
}
