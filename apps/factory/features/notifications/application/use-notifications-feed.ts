"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Notification } from "../domain/types";
import { notificationService } from "../infrastructure";
import { notificationsApi } from "../../../lib/api";

const queryKey = ["notifications-feed"] as const;

export function useNotificationsFeed() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey,
    queryFn: () => notificationService.list(),
  });

  const rows = query.data ?? [];
  const status = query.isLoading ? "loading" as const : query.isError ? "error" as const : "ready" as const;
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load notifications"
    : null;

  const retry = React.useCallback(() => {
    void query.refetch();
  }, [query]);

  const markAsRead = React.useCallback(
    (id: string) => {
      queryClient.setQueryData<Notification[]>(queryKey, (current) =>
        (current ?? []).map((row) => (row.id === id ? { ...row, unread: false } : row)),
      );
      void notificationsApi.markRead(id).catch(() => {
        /* optimistic — keep the row marked read even if the sync fails */
      });
    },
    [queryClient],
  );

  const markAllRead = React.useCallback(() => {
    queryClient.setQueryData<Notification[]>(queryKey, (current) =>
      (current ?? []).map((row) => ({ ...row, unread: false })),
    );
    void notificationsApi.markAllRead().catch(() => {
      /* optimistic */
    });
  }, [queryClient]);

  return {
    status,
    rows,
    error,
    markAsRead,
    markAllRead,
    retry,
  };
}
