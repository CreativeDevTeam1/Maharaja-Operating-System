"use client";

import * as React from "react";
import type { AlertRow, AlertStatus } from "../domain/types";
import { alertsService } from "../infrastructure";

export function useAlertDetail() {
  // Null when no alert was opened from the list; showing a demo alert instead
  // presented a fabricated batch as a live near-expiry warning.
  const [alert, setAlert] = React.useState<AlertRow | null>(() => alertsService.loadSelected());

  const setStatus = React.useCallback((next: AlertStatus) => {
    setAlert((current) => {
      if (!current) return current;
      const updated = alertsService.updateStatus(current, next);
      alertsService.storeSelected(updated);
      return updated;
    });
  }, []);

  return { alert, setStatus };
}
