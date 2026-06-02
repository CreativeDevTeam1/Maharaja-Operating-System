"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { AlertRow, AlertStatus } from "../domain/types";
import { AlertsService } from "./alerts-service";
import { MockAlertsRepository } from "../infrastructure/mock-alerts-repository";

const alertsService = new AlertsService(new MockAlertsRepository());

type QueueState =
  | { status: "loading"; rows: AlertRow[]; error: null }
  | { status: "ready"; rows: AlertRow[]; error: null }
  | { status: "error"; rows: AlertRow[]; error: string };

export function useAlertsQueue() {
  const router = useRouter();
  const [state, setState] = React.useState<QueueState>({ status: "loading", rows: [], error: null });

  React.useEffect(() => {
    let cancelled = false;
    alertsService
      .listAlerts()
      .then((rows) => {
        if (cancelled) return;
        setState({ status: "ready", rows, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({ status: "error", rows: [], error: cause instanceof Error ? cause.message : "Failed to load alerts" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateRowStatus = React.useCallback((id: string, next: AlertStatus) => {
    setState((current) => ({
      ...current,
      rows: current.rows.map((row) => (row.alertId === id ? { ...row, status: next } : row)),
    }));
  }, []);

  const markAllRead = React.useCallback(() => {
    setState((current) => ({
      ...current,
      rows: current.rows.map((row) => (row.status === "unread" ? { ...row, status: "active" } : row)),
    }));
  }, []);

  const openDetail = React.useCallback((row: AlertRow) => {
    alertsService.storeSelected(row);
    router.push("/dashboard/inventory/alerts-monitoring/alert-detail");
  }, [router]);

  return { ...state, updateRowStatus, markAllRead, openDetail };
}
