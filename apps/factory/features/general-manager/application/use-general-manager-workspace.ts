"use client";

import * as React from "react";
import type { KitchenDiscrepancyDisposition } from "@maharaja/api/factory";
import type { GeneralManagerWorkspace } from "../domain/types";
import { generalManagerService } from "../infrastructure";

export type GeneralManagerWorkspaceState =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: GeneralManagerWorkspace; error: null }
  | { status: "error"; data: null; error: string };

/**
 * Outcome of a queue decision. Callers need the success/failure split to
 * confirm the decision to the reviewer, and the message so a dialog can keep
 * the reviewer's input on screen instead of closing on a failed submit.
 */
export type GmDecisionResult = { ok: true } | { ok: false; error: string };

export type GeneralManagerWorkspaceController = GeneralManagerWorkspaceState & {
  deciding: string | null;
  decideError: string | null;
  approve(path: string, requestId: string): Promise<GmDecisionResult>;
  approvePartial(path: string, requestId: string, approvedQtyByLineId: Record<string, number>, reason: string): Promise<GmDecisionResult>;
  reject(path: string, requestId: string, reason: string): Promise<GmDecisionResult>;
  closeDiscrepancy(path: string, requestId: string, resolutionNote: string, disposition?: KitchenDiscrepancyDisposition, createFollowUpRequest?: boolean): Promise<void>;
  reload(): Promise<void>;
};

export function useGeneralManagerWorkspace(): GeneralManagerWorkspaceController {
  const [state, setState] = React.useState<GeneralManagerWorkspaceState>({
    status: "loading",
    data: null,
    error: null,
  });
  const [deciding, setDeciding] = React.useState<string | null>(null);
  const [decideError, setDecideError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setState((current) => (current.status === "ready" ? current : { status: "loading", data: null, error: null }));
    try {
      const data = await generalManagerService.getWorkspace();
      setState({ status: "ready", data, error: null });
    } catch (cause) {
      setState({
        status: "error",
        data: null,
        error: cause instanceof Error ? cause.message : "Failed to load general manager workspace",
      });
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    generalManagerService
      .getWorkspace()
      .then((data) => {
        if (cancelled) return;
        setState({ status: "ready", data, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({
          status: "error",
          data: null,
          error: cause instanceof Error ? cause.message : "Failed to load general manager workspace",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    // Refresh operational metrics periodically until the backend exposes a push channel.
    const interval = window.setInterval(() => {
      void load();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [load]);

  const runDecision = React.useCallback(async (
    requestId: string,
    fallbackError: string,
    submit: () => Promise<unknown>,
  ): Promise<GmDecisionResult> => {
    setDeciding(requestId);
    setDecideError(null);
    try {
      await submit();
      await load();
      return { ok: true };
    } catch (cause) {
      const error = cause instanceof Error ? cause.message : fallbackError;
      setDecideError(error);
      return { ok: false, error };
    } finally {
      setDeciding(null);
    }
  }, [load]);

  const approve = React.useCallback((path: string, requestId: string) => (
    runDecision(requestId, "Failed to approve request.", () => generalManagerService.approve(path))
  ), [runDecision]);

  const approvePartial = React.useCallback((path: string, requestId: string, approvedQtyByLineId: Record<string, number>, reason: string) => (
    runDecision(requestId, "Failed to partially approve request.", () => (
      generalManagerService.approvePartial(path, approvedQtyByLineId, reason)
    ))
  ), [runDecision]);

  const reject = React.useCallback((path: string, requestId: string, reason: string) => (
    runDecision(requestId, "Failed to reject request.", () => generalManagerService.reject(path, reason))
  ), [runDecision]);

  const closeDiscrepancy = React.useCallback(async (path: string, requestId: string, resolutionNote: string, disposition?: KitchenDiscrepancyDisposition, createFollowUpRequest?: boolean) => {
    setDeciding(requestId);
    setDecideError(null);
    try {
      await generalManagerService.closeDiscrepancy(path, resolutionNote, disposition, createFollowUpRequest);
      await load();
    } catch (cause) {
      setDecideError(cause instanceof Error ? cause.message : "Failed to close discrepancy.");
    } finally {
      setDeciding(null);
    }
  }, [load]);

  return { ...state, deciding, decideError, approve, approvePartial, reject, closeDiscrepancy, reload: load };
}
