"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AlertRow, AlertStatus } from "../domain/types";
import { alertsService } from "../infrastructure";

const queryKey = ["alerts-queue"] as const;

export function useAlertsQueue() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey,
    queryFn: () => alertsService.listAlerts(),
  });

  const rows = query.data ?? [];
  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load alerts"
    : null;

  const updateRowStatus = React.useCallback(
    (id: string, next: AlertStatus) => {
      queryClient.setQueryData<AlertRow[]>(queryKey, (current) =>
        (current ?? []).map((row) => (row.alertId === id ? { ...row, status: next } : row)),
      );
    },
    [queryClient],
  );

  const markAllRead = React.useCallback(() => {
    queryClient.setQueryData<AlertRow[]>(queryKey, (current) =>
      (current ?? []).map((row) => (row.status === "unread" ? { ...row, status: "active" } : row)),
    );
  }, [queryClient]);

  const openDetail = React.useCallback(
    (row: AlertRow) => {
      alertsService.storeSelected(row);
      router.push("/dashboard/inventory/alerts-monitoring/alert-detail");
    },
    [router],
  );

  return { status, rows, error, updateRowStatus, markAllRead, openDetail };
}
