"use client";

import * as React from "react";
import { isConflict } from "@maharaja/api/errors";
import type { ReceiptEditInput, SavedReceiptDetail } from "../domain/types";
import { goodsReceiptService } from "../infrastructure";

/** Null when nothing was saved this session and no id was supplied. */
export function useSavedReceipt(id?: string | null): SavedReceiptDetail | null {
  const [receipt, setReceipt] = React.useState<SavedReceiptDetail | null>(() => goodsReceiptService.loadLastSaved());

  React.useEffect(() => {
    let cancelled = false;

    if (id) {
      goodsReceiptService.getSaved(id).then((stored) => {
        if (cancelled || !stored) return;
        setReceipt(stored);
      });
      return () => {
        cancelled = true;
      };
    }

    return () => {
      cancelled = true;
    };
  }, [id]);

  return receipt;
}

export function useSavedReceiptDetail(id?: string | null) {
  const [receipt, setReceipt] = React.useState<SavedReceiptDetail | null>(() => goodsReceiptService.loadLastSaved());
  const [loading, setLoading] = React.useState(Boolean(id));
  const [error, setError] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    if (!id) {
      const stored = goodsReceiptService.loadLastSaved();
      if (stored) setReceipt(stored);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const stored = await goodsReceiptService.getSaved(id);
      if (stored) setReceipt(stored);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load receipt.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void reload();
    });
    return () => {
      active = false;
    };
  }, [reload]);

  const voidReceipt = React.useCallback(async () => {
    if (!id) throw new Error("Receipt id is missing.");
    try {
      await goodsReceiptService.voidSaved(id);
      await reload();
    } catch (cause) {
      if (isConflict(cause)) {
        throw new Error("This receipt cannot be voided because its received stock was already used.");
      }
      throw cause;
    }
  }, [id, reload]);

  const attachSignedReceipt = React.useCallback(async (file: File) => {
    if (!id) throw new Error("Receipt id is missing.");
    await goodsReceiptService.attachSignedReceipt(id, file);
    await reload();
  }, [id, reload]);

  const updateReceipt = React.useCallback(async (input: ReceiptEditInput, requestApproval: boolean) => {
    if (!id) throw new Error("Receipt id is missing.");
    if (requestApproval) await goodsReceiptService.requestLateEdit(id, input);
    else await goodsReceiptService.updateSaved(id, input);
    await reload();
  }, [id, reload]);

  return { receipt, loading, error, reload, voidReceipt, attachSignedReceipt, updateReceipt };
}
