"use client";

import * as React from "react";
import type { BranchDispatchResult } from "../domain/types";
import { BranchDistributionService } from "./branch-distribution-service";
import { MockBranchDistributionRepository } from "../infrastructure/mock-branch-distribution-repository";
import { demoBranchDispatchResult } from "../infrastructure/demo-branch-dispatch-result";

const service = new BranchDistributionService(new MockBranchDistributionRepository());

export function useBranchDispatchResult(): BranchDispatchResult {
  const [result, setResult] = React.useState<BranchDispatchResult>(demoBranchDispatchResult);

  React.useEffect(() => {
    const stored = service.loadLastResult();
    if (stored) setResult(stored);
  }, []);

  return result;
}
