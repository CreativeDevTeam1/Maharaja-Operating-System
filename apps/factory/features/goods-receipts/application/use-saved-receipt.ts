"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isConflict } from "@maharaja/api/errors";
import type { ReceiptEditInput, SavedReceiptDetail } from "../domain/types";
import { goodsReceiptService } from "../infrastructure";

/** Null when nothing was saved this session and no id was supplied. */
export function useSavedReceipt(id?: string | null): SavedReceiptDetail | null {
  const lastSaved = React.useMemo(() => goodsReceiptService.loadLastSaved(), []);
  const query = useQuery({
    queryKey: ["saved-receipt", id],
    queryFn: () => goodsReceiptService.getSaved(id as string),
    enabled: Boolean(id),
  });

  if (id) return query.data ?? lastSaved;
  return lastSaved;
}

export function useSavedReceiptDetail(id?: string | null) {
  const queryClient = useQueryClient();
  const lastSaved = React.useMemo(() => goodsReceiptService.loadLastSaved(), []);
  const queryKey = React.useMemo(() => ["saved-receipt", id] as const, [id]);

  const query = useQuery({
    queryKey,
    queryFn: () => goodsReceiptService.getSaved(id as string),
    enabled: Boolean(id),
  });

  const receipt = id ? query.data ?? lastSaved ?? null : lastSaved ?? null;
  const loading = Boolean(id) && query.isLoading;
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load receipt."
    : null;

  const reload = React.useCallback(async () => {
    if (!id) return;
    await query.refetch();
  }, [id, query]);

  const voidReceipt = React.useCallback(async () => {
    if (!id) throw new Error("Receipt id is missing.");
    try {
      await goodsReceiptService.voidSaved(id);
      await queryClient.invalidateQueries({ queryKey });
    } catch (cause) {
      if (isConflict(cause)) {
        throw new Error("This receipt cannot be voided because its received stock was already used.");
      }
      throw cause;
    }
  }, [id, queryClient, queryKey]);

  const attachSignedReceipt = React.useCallback(async (file: File) => {
    if (!id) throw new Error("Receipt id is missing.");
    await goodsReceiptService.attachSignedReceipt(id, file);
    await queryClient.invalidateQueries({ queryKey });
  }, [id, queryClient, queryKey]);

  const attachSupplierInvoice = React.useCallback(async (file: File) => {
    if (!id) throw new Error("Receipt id is missing.");
    await goodsReceiptService.attachSupplierInvoice(id, file);
    await queryClient.invalidateQueries({ queryKey });
  }, [id, queryClient, queryKey]);

  const updateReceipt = React.useCallback(async (input: ReceiptEditInput, requestApproval: boolean) => {
    if (!id) throw new Error("Receipt id is missing.");
    if (requestApproval) await goodsReceiptService.requestLateEdit(id, input);
    else await goodsReceiptService.updateSaved(id, input);
    await queryClient.invalidateQueries({ queryKey });
  }, [id, queryClient, queryKey]);

  return { receipt, loading, error, reload, voidReceipt, attachSignedReceipt, attachSupplierInvoice, updateReceipt };
}
