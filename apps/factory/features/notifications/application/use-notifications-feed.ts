"use client";

import * as React from "react";
import type { Notification } from "../domain/types";
import { notificationService } from "../infrastructure";
import { notificationsApi } from "../../../lib/api";

type FeedState =
  | { status: "loading"; rows: Notification[]; error: null }
  | { status: "ready"; rows: Notification[]; error: null }
  | { status: "error"; rows: Notification[]; error: string };

export function useNotificationsFeed() {
  const [state, setState] = React.useState<FeedState>({ status: "loading", rows: [], error: null });
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    notificationService
      .list()
      .then((rows) => {
        if (cancelled) return;
        setState({ status: "ready", rows, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        const message = cause instanceof Error ? cause.message : "Failed to load notifications";
        setState({ status: "error", rows: [], error: message });
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = React.useCallback(() => {
    setState({ status: "loading", rows: [], error: null });
    setReloadKey((current) => current + 1);
  }, []);

  const markAsRead = React.useCallback((id: string) => {
    setState((current) => ({
      ...current,
      rows: current.rows.map((row) => (row.id === id ? { ...row, unread: false } : row)),
    }));
    void notificationsApi.markRead(id).catch(() => {
      /* optimistic — keep the row marked read even if the sync fails */
    });
  }, []);

  const markAllRead = React.useCallback(() => {
    setState((current) => ({
      ...current,
      rows: current.rows.map((row) => ({ ...row, unread: false })),
    }));
    void notificationsApi.markAllRead().catch(() => {
      /* optimistic */
    });
  }, []);

  const dismiss = React.useCallback((id: string) => {
    setState((current) => ({
      ...current,
      rows: current.rows.filter((row) => row.id !== id),
    }));
  }, []);

  return {
    status: state.status,
    rows: state.rows,
    error: state.error,
    markAsRead,
    markAllRead,
    dismiss,
    retry,
  };
}
