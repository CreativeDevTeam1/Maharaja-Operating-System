"use client";

import * as React from "react";
import type { AdjustmentResult } from "../domain/types";
import { demoAdjustmentResult } from "../infrastructure/demo-adjustment-result";
import { inventoryAdjustmentService } from "../infrastructure";
import { inventoryAdjustmentsApi } from "@/lib/api";

function toStatus(status: string): AdjustmentResult["status"] {
  if (status === "Approved") return "Approved";
  if (status === "Rejected") return "Rejected";
  return "Pending GM Approval";
}

export function useAdjustmentResult(): AdjustmentResult {
  const [result, setResult] = React.useState<AdjustmentResult>(
    () => inventoryAdjustmentService.loadLastResult() ?? demoAdjustmentResult,
  );

  React.useEffect(() => {
    const stored = inventoryAdjustmentService.loadLastResult();
    if (!stored) return;
    void inventoryAdjustmentsApi
      .list({ limit: 500 })
      .then((rows) => {
        const current = rows.find((row) => row.id === stored.adjustmentId || row.adjustmentNumber === stored.adjustmentId);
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
