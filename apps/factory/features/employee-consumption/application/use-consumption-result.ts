"use client";

import * as React from "react";
import type { ConsumptionResult } from "../domain/types";
import { demoConsumptionResult } from "../infrastructure/demo-consumption-result";
import { employeeConsumptionService } from "../infrastructure";
import { employeeConsumptionsApi } from "@/lib/api";

function toStatus(status: string): ConsumptionResult["status"] {
  if (status === "Approved") return "Approved";
  if (status === "Rejected") return "Rejected";
  return "Pending GM Approval";
}

export function useConsumptionResult(): ConsumptionResult {
  const [result, setResult] = React.useState<ConsumptionResult>(
    () => employeeConsumptionService.loadLastResult() ?? demoConsumptionResult,
  );

  React.useEffect(() => {
    const stored = employeeConsumptionService.loadLastResult();
    if (!stored) return;
    void employeeConsumptionsApi
      .list({ limit: 500 })
      .then((rows) => {
        const current = rows.find((row) => row.id === stored.recordId || row.consumptionNumber === stored.recordId);
        if (!current) return;
        setResult((previous) => ({
          ...previous,
          status: toStatus(current.status),
          decidedBy: current.approvedByUserId || current.rejectedByUserId ? "General Manager" : previous.decidedBy,
          decisionTime: current.approvedAt || current.rejectedAt
            ? new Date(current.approvedAt ?? current.rejectedAt ?? "").toLocaleString("en-GB")
            : previous.decisionTime,
          rejectionReason: current.rejectionReason ?? previous.rejectionReason,
          transferVoucherId: current.transferVoucherId ?? previous.transferVoucherId,
        }));
      })
      .catch(() => {});
  }, []);

  return result;
}
