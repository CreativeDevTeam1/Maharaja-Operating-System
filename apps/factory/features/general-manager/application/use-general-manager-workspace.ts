"use client";

import * as React from "react";
import type { GeneralManagerWorkspace } from "../domain/types";
import { generalManagerService } from "../infrastructure";

export type GeneralManagerWorkspaceState =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: GeneralManagerWorkspace; error: null }
  | { status: "error"; data: null; error: string };

export type GeneralManagerWorkspaceController = GeneralManagerWorkspaceState & {
  deciding: string | null;
  decideError: string | null;
  approve(path: string, requestId: string): Promise<void>;
  approvePartial(path: string, requestId: string, approvedQtyByLineId: Record<string, number>, reason: string): Promise<void>;
  reject(path: string, requestId: string, reason: string): Promise<void>;
  closeDiscrepancy(path: string, requestId: string, resolutionNote: string): Promise<void>;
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

  const approve = React.useCallback(async (path: string, requestId: string) => {
    setDeciding(requestId);
    setDecideError(null);
    try {
      await generalManagerService.approve(path);
      await load();
    } catch (cause) {
      setDecideError(cause instanceof Error ? cause.message : "Failed to approve request.");
    } finally {
      setDeciding(null);
    }
  }, [load]);

  const approvePartial = React.useCallback(async (path: string, requestId: string, approvedQtyByLineId: Record<string, number>, reason: string) => {
    setDeciding(requestId);
    setDecideError(null);
    try {
      await generalManagerService.approvePartial(path, approvedQtyByLineId, reason);
      await load();
    } catch (cause) {
      setDecideError(cause instanceof Error ? cause.message : "Failed to partially approve request.");
    } finally {
      setDeciding(null);
    }
  }, [load]);

  const reject = React.useCallback(async (path: string, requestId: string, reason: string) => {
    setDeciding(requestId);
    setDecideError(null);
    try {
      await generalManagerService.reject(path, reason);
      await load();
    } catch (cause) {
      setDecideError(cause instanceof Error ? cause.message : "Failed to reject request.");
    } finally {
      setDeciding(null);
    }
  }, [load]);

  const closeDiscrepancy = React.useCallback(async (path: string, requestId: string, resolutionNote: string) => {
    setDeciding(requestId);
    setDecideError(null);
    try {
      await generalManagerService.closeDiscrepancy(path, resolutionNote);
      await load();
    } catch (cause) {
      setDecideError(cause instanceof Error ? cause.message : "Failed to close discrepancy.");
    } finally {
      setDeciding(null);
    }
  }, [load]);

  return { ...state, deciding, decideError, approve, approvePartial, reject, closeDiscrepancy, reload: load };
}
