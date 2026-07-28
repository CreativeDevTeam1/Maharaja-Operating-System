"use client";

import * as React from "react";
import type { AlertRow, AlertStatus } from "../domain/types";
import { alertsService } from "../infrastructure";
import { demoSelectedAlert } from "../infrastructure/demo-selected-alert";

export function useAlertDetail() {
  const [alert, setAlert] = React.useState<AlertRow>(
    () => alertsService.loadSelected() ?? demoSelectedAlert,
  );

  const setStatus = React.useCallback((next: AlertStatus) => {
    setAlert((current) => {
      const updated = alertsService.updateStatus(current, next);
      alertsService.storeSelected(updated);
      return updated;
    });
  }, []);

  return { alert, setStatus };
}
