"use client";

import * as React from "react";
import type { AlertRow, AlertStatus } from "../domain/types";
import { AlertsService } from "./alerts-service";
import { MockAlertsRepository } from "../infrastructure/mock-alerts-repository";
import { demoSelectedAlert } from "../infrastructure/demo-selected-alert";

const alertsService = new AlertsService(new MockAlertsRepository());

export function useAlertDetail() {
  const [alert, setAlert] = React.useState<AlertRow>(demoSelectedAlert);

  React.useEffect(() => {
    const stored = alertsService.loadSelected();
    if (stored) setAlert(stored);
  }, []);

  const setStatus = React.useCallback((next: AlertStatus) => {
    setAlert((current) => {
      const updated = alertsService.updateStatus(current, next);
      alertsService.storeSelected(updated);
      return updated;
    });
  }, []);

  return { alert, setStatus };
}
