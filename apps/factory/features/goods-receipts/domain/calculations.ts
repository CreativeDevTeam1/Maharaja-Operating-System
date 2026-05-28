import type { ReceiptLineInput, SkuOption } from "./types";
import type { LineErrorKey } from "./types";

export type LineDetail = {
  line: ReceiptLineInput;
  sku: SkuOption | undefined;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  errors: LineErrorKey[];
};

export type ReceiptTotals = {
  totalQuantity: number;
  totalValue: number;
  currentStockQty: number;
  currentStockValue: number;
  currentWac: number;
  newEstimatedWac: number;
  wacChange: number;
  wacSpike: boolean;
};

export function detailLines(lines: ReceiptLineInput[], skus: SkuOption[]): LineDetail[] {
  return lines.map((line) => {
    const sku = skus.find((item) => item.id === line.skuId);
    const quantity = Number(line.quantityGrams);
    const unitPrice = Number(line.unitPrice);
    const lineTotal = Number.isFinite(quantity) && Number.isFinite(unitPrice) ? quantity * unitPrice : 0;
    const errors: LineErrorKey[] = [];
    if (!sku) errors.push("SKU required");
    if (sku && !sku.isActive) errors.push("Inactive SKU");
    if (!Number.isFinite(quantity) || quantity <= 0) errors.push("Quantity must be greater than zero");
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) errors.push("Unit price must be greater than zero");
    if (line.perishable && !line.expiryDate) errors.push("Expiry required");
    return { line, sku, quantity, unitPrice, lineTotal, errors };
  });
}

export function calculateTotals(details: LineDetail[]): ReceiptTotals {
  const totalQuantity = details.reduce((sum, item) => sum + Math.max(item.quantity || 0, 0), 0);
  const totalValue = details.reduce((sum, item) => sum + Math.max(item.lineTotal || 0, 0), 0);
  const currentStockValue = details.reduce((sum, item) => sum + (item.sku ? item.sku.currentStock * item.sku.currentWac : 0), 0);
  const currentStockQty = details.reduce((sum, item) => sum + (item.sku ? item.sku.currentStock : 0), 0);
  const currentWac = currentStockQty > 0 ? currentStockValue / currentStockQty : 0;
  const newEstimatedWac = currentStockQty + totalQuantity > 0 ? (currentStockValue + totalValue) / (currentStockQty + totalQuantity) : 0;
  const wacChange = currentWac > 0 ? ((newEstimatedWac - currentWac) / currentWac) * 100 : 0;
  const wacSpike = wacChange > 10;
  return { totalQuantity, totalValue, currentStockQty, currentStockValue, currentWac, newEstimatedWac, wacChange, wacSpike };
}
