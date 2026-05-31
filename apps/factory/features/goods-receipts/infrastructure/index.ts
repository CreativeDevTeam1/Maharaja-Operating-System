/**
 * Goods Receipts — composition root (dependency wiring for this feature).
 *
 * This is the ONE place that decides which repository implementation backs the
 * feature. Application hooks import `goodsReceiptService` from here and must
 * never construct a repository themselves.
 *
 * Backend swap = change the single line below from `MockGoodsReceiptRepository`
 * to the API-backed repository. Hooks and UI stay untouched.
 */

import { GoodsReceiptService } from "../application/goods-receipt-service";
import { MockGoodsReceiptRepository } from "./mock-goods-receipt-repository";

export const goodsReceiptService = new GoodsReceiptService(new MockGoodsReceiptRepository());

// Single infrastructure import surface for application code.
export { newLineId } from "./mock-goods-receipt-repository";
