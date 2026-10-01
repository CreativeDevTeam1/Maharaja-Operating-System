import type { ReceiptLineInput, SkuOption } from "./types";
import type { LineErrorKey } from "./types";

export type LineDetail = {
  line: ReceiptLineInput;
  sku: SkuOption | undefined;
  quantity: number;
  unitPrice: number;
  lineSubtotal: number;
  taxRate: number;
  taxAmount: number;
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
    const totalCost = !line.totalCost ? quantity * Number(line.unitPrice) : Number(line.totalCost);
    const unitPrice = Number.isFinite(quantity) && quantity > 0 && Number.isFinite(totalCost) ? totalCost / quantity : 0;
    const lineSubtotal = Number.isFinite(totalCost) ? totalCost : 0;
    const taxRate = line.taxTreatment === "taxable" ? Number(line.taxRate) : 0;
    const taxAmount = Number.isFinite(taxRate) ? lineSubtotal * taxRate / 100 : 0;
    const lineTotal = lineSubtotal + taxAmount;
    const errors: LineErrorKey[] = [];
    if (!sku) errors.push("SKU required");
    if (sku && !sku.isActive) errors.push("Inactive SKU");
    if (!Number.isFinite(quantity) || quantity <= 0) errors.push("Quantity must be greater than zero");
    if (!Number.isFinite(totalCost) || totalCost <= 0) errors.push("Total cost must be greater than zero");
    if (line.perishable && !line.expiryDate) errors.push("Expiry required");
    if (line.taxTreatment === "taxable" && (line.taxRate.trim() === "" || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100)) {
      errors.push("Tax rate must be between 0 and 100");
    }
    return { line, sku, quantity, unitPrice, lineSubtotal, taxRate, taxAmount, lineTotal, errors };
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
