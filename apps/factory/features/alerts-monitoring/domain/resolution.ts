import type { AlertRow } from "./types";

export function canMarkResolved(alert: AlertRow): boolean {
  if (alert.status === "resolved") return false;
  if (alert.category === "FINANCE_PUSH_FAILURE") {
    return (alert.retryCount ?? 0) > 0;
  }
  if (alert.category === "DELIVERY_PARTIAL_48H" || alert.category === "DELIVERY_EXCEPTION") {
    return alert.remainingBalance === "0 g" || alert.status === "active";
  }
  if (alert.category === "LOW_STOCK") {
    return alert.status === "active" || alert.status === "snoozed";
  }
  return alert.status === "active" || alert.status === "snoozed";
}
