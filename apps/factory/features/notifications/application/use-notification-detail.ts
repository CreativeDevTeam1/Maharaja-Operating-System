"use client";

import * as React from "react";
import type { Notification } from "../domain/types";
import { notificationService } from "../infrastructure";
import { notificationsApi } from "../../../lib/api";

type DetailState =
  | { status: "loading"; notification: null; error: null }
  | { status: "ready"; notification: Notification; error: null }
  | { status: "notfound"; notification: null; error: "Notification not found" }
  | { status: "error"; notification: null; error: string };

export function useNotificationDetail(id: string) {
  const [state, setState] = React.useState<DetailState>({ status: "loading", notification: null, error: null });

  React.useEffect(() => {
    let cancelled = false;
    notificationService
      .getById(id)
      .then((notification) => {
        if (cancelled) return;
        if (notification) {
          setState({ status: "ready", notification, error: null });
        } else {
          setState({ status: "notfound", notification: null, error: "Notification not found" });
        }
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({ status: "error", notification: null, error: cause instanceof Error ? cause.message : "Failed to load notification" });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const markRead = React.useCallback(() => {
    setState((current) => {
      if (current.status !== "ready") return current;
      void notificationsApi.markRead(current.notification.id).catch(() => {
        /* optimistic — UI stays read even if the sync fails */
      });
      return { ...current, notification: { ...current.notification, unread: false } };
    });
  }, []);

  return { ...state, markRead };
}
