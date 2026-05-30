import type { ConsumptionLine, ConsumptionSkuOption, LineErrorKey } from "./types";

export type ConsumptionLineDetail = {
  line: ConsumptionLine;
  sku: ConsumptionSkuOption;
  quantity: number;
  estimatedCost: number;
  errors: LineErrorKey[];
};

export function detailConsumptionLines(
  lines: ConsumptionLine[],
  skuOptions: ConsumptionSkuOption[],
): ConsumptionLineDetail[] {
  return lines.map((line) => {
    const sku = skuOptions.find((item) => item.id === line.skuId) ?? skuOptions[0];
    const quantity = Number(line.quantityGrams);
    const estimatedCost = Number.isFinite(quantity) ? quantity * sku.currentWac : 0;
    const errors: LineErrorKey[] = [];
    if (!sku.allowsEmployeeConsumption) errors.push("SKU must allow EMPLOYEE_CONSUMPTION");
    if (!Number.isFinite(quantity) || quantity <= 0) errors.push("Quantity must be greater than zero");
    if (!Number.isInteger(quantity)) errors.push("Quantity must be in grams");
    if (quantity > sku.availableUnexpiredGrams) errors.push("Enough unexpired stock must be available");
    if (sku.availableUnexpiredGrams - quantity < 0) errors.push("No negative stock");
    return { line, sku, quantity, estimatedCost, errors };
  });
}

export function summarizeConsumption(details: ConsumptionLineDetail[]) {
  const totalQuantity = details.reduce(
    (sum, item) => sum + Math.max(Number.isFinite(item.quantity) ? item.quantity : 0, 0),
    0,
  );
  const totalEstimatedCost = details.reduce((sum, item) => sum + Math.max(item.estimatedCost, 0), 0);
  const hasErrors = details.some((item) => item.errors.length > 0);
  const expiredSkippedCount = details.reduce((sum, item) => sum + item.sku.expiredSkipped, 0);
  return { totalQuantity, totalEstimatedCost, hasErrors, expiredSkippedCount };
}
