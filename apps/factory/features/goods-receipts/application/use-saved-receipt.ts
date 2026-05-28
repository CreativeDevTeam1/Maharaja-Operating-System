"use client";

import * as React from "react";
import type { SavedReceiptDetail } from "../domain/types";
import { GoodsReceiptService } from "./goods-receipt-service";
import { MockGoodsReceiptRepository } from "../infrastructure/mock-goods-receipt-repository";
import { demoSavedReceipt } from "../infrastructure/demo-saved-receipt";

const goodsReceiptService = new GoodsReceiptService(new MockGoodsReceiptRepository());

export function useSavedReceipt(): SavedReceiptDetail {
  const [receipt, setReceipt] = React.useState<SavedReceiptDetail>(demoSavedReceipt);

  React.useEffect(() => {
    const stored = goodsReceiptService.loadLastSaved();
    if (stored) setReceipt(stored);
  }, []);

  return receipt;
}
