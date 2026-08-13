"use client";

import * as React from "react";
import type { AdjustmentResult } from "../domain/types";
import { inventoryAdjustmentService } from "../infrastructure";
import { inventoryAdjustmentsApi } from "@/lib/api";
import { formatDateTime } from "@/lib";

function toStatus(status: string): AdjustmentResult["status"] {
  if (status === "Approved") return "Approved";
  if (status === "Rejected") return "Rejected";
  return "Pending GM Approval";
}

/**
 * Null when this session has not submitted an adjustment. It used to fall back to a
 * demo record, which rendered a fabricated approval as if it were a real one.
 */
export function useAdjustmentResult(): AdjustmentResult | null {
  const [result, setResult] = React.useState<AdjustmentResult | null>(
    () => inventoryAdjustmentService.loadLastResult(),
  );

  React.useEffect(() => {
    const stored = inventoryAdjustmentService.loadLastResult();
    if (!stored) return;
    void inventoryAdjustmentsApi
      .list({ limit: 500 })
      .then((rows) => {
        const current = rows.find((row) => row.id === stored.adjustmentId || row.adjustmentNumber === stored.adjustmentId);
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
