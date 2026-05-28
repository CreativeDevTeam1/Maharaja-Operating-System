"use client";

import * as React from "react";
import type { Notification } from "../domain/types";
import { NotificationService } from "./notification-service";
import { MockNotificationRepository } from "../infrastructure/mock-notification-repository";

const notificationService = new NotificationService(new MockNotificationRepository());

type FeedState =
  | { status: "loading"; rows: Notification[]; error: null }
  | { status: "ready"; rows: Notification[]; error: null }
  | { status: "error"; rows: Notification[]; error: string };

export function useNotificationsFeed() {
  const [state, setState] = React.useState<FeedState>({ status: "loading", rows: [], error: null });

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
  }, []);

  const markAsRead = React.useCallback((id: string) => {
    setState((current) => ({
      ...current,
      rows: current.rows.map((row) => (row.id === id ? { ...row, unread: false } : row)),
    }));
  }, []);

  const markAllRead = React.useCallback(() => {
    setState((current) => ({
      ...current,
      rows: current.rows.map((row) => ({ ...row, unread: false })),
    }));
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
  };
}
