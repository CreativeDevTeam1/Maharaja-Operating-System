"use client";

import * as React from "react";
import type { ConsumptionResult } from "../domain/types";
import { employeeConsumptionService } from "../infrastructure";
import { employeeConsumptionsApi } from "@/lib/api";
import { formatDateTime } from "@/lib";

function toStatus(status: string): ConsumptionResult["status"] {
  if (status === "Approved") return "Approved";
  if (status === "Rejected") return "Rejected";
  return "Pending GM Approval";
}

/** Null when this session has not submitted a consumption record. */
export function useConsumptionResult(): ConsumptionResult | null {
  const [result, setResult] = React.useState<ConsumptionResult | null>(
    () => employeeConsumptionService.loadLastResult(),
  );

  React.useEffect(() => {
    const stored = employeeConsumptionService.loadLastResult();
    if (!stored) return;
    void employeeConsumptionsApi
      .list({ limit: 500 })
      .then((rows) => {
        const current = rows.find((row) => row.id === stored.recordId || row.consumptionNumber === stored.recordId);
        if (!current) return;
        setResult((previous) => previous && ({
          ...previous,
          status: toStatus(current.status),
          decidedBy: current.approvedByUserId || current.rejectedByUserId ? "General Manager" : previous.decidedBy,
          decisionTime: current.approvedAt || current.rejectedAt
            ? formatDateTime(current.approvedAt ?? current.rejectedAt)
            : previous.decisionTime,
          rejectionReason: current.rejectionReason ?? previous.rejectionReason,
          transferVoucherId: current.transferVoucherId ?? previous.transferVoucherId,
        }));
      })
      .catch(() => {});
  }, []);

  return result;
}
