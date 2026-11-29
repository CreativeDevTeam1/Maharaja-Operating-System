"use client";

import * as React from "react";
import { isConflict } from "@maharaja/api/errors";
import {
  approvalQuantities,
  canApproveAvailable,
  canApproveFull,
  partRequestGrams,
  validateCustomQty,
  willCreatePartRequest,
  type ApprovalMode,
} from "../domain/approval";
import type { KitchenAvailabilitySnapshot } from "../domain/types";
import { kitchenManagerService } from "../infrastructure";

export type KitchenDecisionController = {
  snapshot: KitchenAvailabilitySnapshot | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  /** Set after a 409: the numbers on screen were refreshed and the approver should re-read them. */
  refreshed: boolean;
  mode: ApprovalMode;
  customByLineId: Record<string, string>;
  setMode(mode: ApprovalMode): void;
  setCustomQty(lineId: string, value: string): void;
  customError(lineId: string): "negative" | "over-cap" | "not-a-number" | null;
  canApproveFull: boolean;
  canApproveAvailable: boolean;
  canSubmit: boolean;
  /** Grams the current selection would approve and send now. */
  approvedTotal: number;
  /** Grams that would become a part request under the current selection. */
  pendingShortfall: number;
  willSplit: boolean;
  refresh(): Promise<void>;
  approve(reason: string): Promise<boolean>;
};

/**
 * Drives one approval decision. Availability is re-read whenever the dialog opens and again
 * on a conflict, because the number the approver is looking at is stale the moment it
 * renders — the same pattern useKitchenDispatch uses when a pick list loses a race.
 */
export function useKitchenDecision(requestId: string | null): KitchenDecisionController {
  const [snapshot, setSnapshot] = React.useState<KitchenAvailabilitySnapshot | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshed, setRefreshed] = React.useState(false);
  const [mode, setMode] = React.useState<ApprovalMode>("available");
  const [customByLineId, setCustomByLineId] = React.useState<Record<string, string>>({});

  const refresh = React.useCallback(async () => {
    if (!requestId) {
      setSnapshot(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const next = await kitchenManagerService.getAvailability(requestId);
      setSnapshot(next);
      // Custom entries are seeded from what is actually on hand, so the default selection is
      // already a legal decision and the approver only edits what they want to change.
      setCustomByLineId(Object.fromEntries(
        next.lines.map((line) => [line.lineId, String(Math.max(0, Math.min(line.requestedG, line.availableG)))]),
      ));
    } catch (cause) {
      setSnapshot(null);
      setError(cause instanceof Error ? cause.message : "Failed to load availability.");
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  // Availability is read when the dialog opens, because the figure the approver decides
  // against must be the warehouse as it is now, not as it was when the queue last polled.
  // The dialog remounts per request, so mode and flags start fresh without resetting here.
  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const setCustomQty = React.useCallback((lineId: string, value: string) => {
    setCustomByLineId((current) => ({ ...current, [lineId]: value }));
  }, []);

  const customError = React.useCallback(
    (lineId: string) => {
      const line = snapshot?.lines.find((item) => item.lineId === lineId);
      if (!line) return null;
      const raw = customByLineId[lineId];
      if (raw === undefined) return null;
      const result = validateCustomQty(line, raw);
      return result.valid ? null : result.reason ?? null;
    },
    [customByLineId, snapshot],
  );

  const quantities = React.useMemo(
    () => (snapshot ? approvalQuantities(snapshot, mode, customByLineId) : {}),
    [customByLineId, mode, snapshot],
  );

  const fullAllowed = canApproveFull(snapshot);
  const availableAllowed = canApproveAvailable(snapshot);

  const canSubmit = React.useMemo(() => {
    if (!snapshot || submitting) return false;
    if (mode === "full") return fullAllowed;
    if (mode === "available") return availableAllowed;
    // Custom has to be internally valid and commit something — a decision that approves
    // nothing at all is a rejection, and the backend says so.
    const everyLineValid = snapshot.lines.every((line) => customError(line.lineId) === null);
    return everyLineValid && Object.values(quantities).some((qty) => qty > 0);
  }, [availableAllowed, customError, fullAllowed, mode, quantities, snapshot, submitting]);

  const approve = React.useCallback(
    async (reason: string) => {
      if (!requestId || !snapshot) return false;

      setSubmitting(true);
      setError(null);
      setRefreshed(false);
      try {
        if (mode === "full") {
          await kitchenManagerService.approveRequest(requestId);
        } else {
          // Hand-picked quantities are the final word; only "approve available" carries the rest forward.
          await kitchenManagerService.approvePartial(requestId, quantities, reason, mode !== "custom");
        }
        return true;
      } catch (cause) {
        if (isConflict(cause)) {
          // Stock moved under the approver. Refresh in place and let them retry against the
          // new numbers rather than dropping them back to the queue with nothing decided.
          await refresh();
          setRefreshed(true);
          setError(cause.message);
          return false;
        }
        setError(cause instanceof Error ? cause.message : "Failed to record the decision.");
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [mode, quantities, refresh, requestId, snapshot],
  );

  return {
    snapshot,
    loading,
    submitting,
    error,
    refreshed,
    mode,
    customByLineId,
    setMode,
    setCustomQty,
    customError,
    canApproveFull: fullAllowed,
    canApproveAvailable: availableAllowed,
    canSubmit,
    approvedTotal: Object.values(quantities).reduce((sum, qty) => sum + qty, 0),
    pendingShortfall: snapshot && mode !== "custom" ? partRequestGrams(snapshot, quantities) : 0,
    willSplit: snapshot && mode !== "custom" ? willCreatePartRequest(snapshot, quantities) : false,
    refresh,
    approve,
  };
}
