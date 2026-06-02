"use client";

import * as React from "react";
import type { SavedReceiptDetail } from "../domain/types";
import { demoSavedReceipt } from "../infrastructure/demo-saved-receipt";
import { goodsReceiptService } from "../infrastructure";

export function useSavedReceipt(id?: string | null): SavedReceiptDetail {
  const [receipt, setReceipt] = React.useState<SavedReceiptDetail>(() => goodsReceiptService.loadLastSaved() ?? demoSavedReceipt);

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

    const stored = goodsReceiptService.loadLastSaved();
    if (stored) setReceipt(stored);
    return () => {
      cancelled = true;
    };
  }, [id]);

  return receipt;
}
