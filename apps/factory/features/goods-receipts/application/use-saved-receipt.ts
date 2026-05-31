"use client";

import * as React from "react";
import type { SavedReceiptDetail } from "../domain/types";
import { demoSavedReceipt } from "../infrastructure/demo-saved-receipt";
import { goodsReceiptService } from "../infrastructure";

export function useSavedReceipt(): SavedReceiptDetail {
  const [receipt, setReceipt] = React.useState<SavedReceiptDetail>(demoSavedReceipt);

  React.useEffect(() => {
    const stored = goodsReceiptService.loadLastSaved();
    if (stored) setReceipt(stored);
  }, []);

  return receipt;
}
