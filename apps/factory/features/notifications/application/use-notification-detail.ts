"use client";

import * as React from "react";
import type { Notification } from "../domain/types";
import { NotificationService } from "./notification-service";
import { MockNotificationRepository } from "../infrastructure/mock-notification-repository";

const notificationService = new NotificationService(new MockNotificationRepository());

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
      return { ...current, notification: { ...current.notification, unread: false } };
    });
  }, []);

  return { ...state, markRead };
}
