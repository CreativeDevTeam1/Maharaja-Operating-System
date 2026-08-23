import type { InventoryAdjustmentResponse } from "@maharaja/api/factory";
import { inventoryAdjustmentsApi, inventoryApi } from "../../../lib/api";
import { shortId } from "../../../lib/formatting";
import type {
  InventoryAdjustmentRepository,
  SubmitAdjustmentInput,
} from "../application/inventory-adjustment-service";
import type { AdjustmentResult, AdjustmentSkuOption } from "../domain/types";
import { isMainInventoryClassification } from "../../skus/domain/types";

const STORAGE_KEY = "maharaja_last_inventory_adjustment";

function toStatus(status: string): AdjustmentResult["status"] {
  if (status === "Approved") return "Approved";
  if (status === "Rejected") return "Rejected";
  return "Pending GM Approval";
}

function toResult(response: InventoryAdjustmentResponse, input?: SubmitAdjustmentInput): AdjustmentResult {
  const firstLine = response.lines[0];
  const sku = input?.sku;
  const batch = input?.batch;
  const quantity = firstLine?.quantityG ?? input?.quantity ?? 0;
  const unitCost = batch?.batchCost ?? sku?.currentWac ?? 0;

  return {
    adjustmentId: response.adjustmentNumber || shortId(response.id, "ADJ"),
    status: toStatus(response.status),
    submittedBy: "Current user",
    submittedAt: new Date().toLocaleString("en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }),
    decidedBy: response.status === "Submitted" ? null : "General Manager",
    decisionTime: response.status === "Submitted" ? null : new Date().toLocaleString("en-GB"),
    rejectionReason: null,
    location: response.sourceLocationId,
    sku: sku?.nameEn ?? sku?.name ?? (firstLine ? shortId(firstLine.skuId, "SKU") : "Unknown SKU"),
    batchId: batch?.id ?? null,
    quantityGrams: quantity,
    reasonCode: response.reasonCode as AdjustmentResult["reasonCode"],
    notes: response.notes ?? input?.draft.notes ?? "",
    currentWac: sku?.currentWac ?? 0,
    batchCost: batch?.batchCost ?? null,
    estimatedCostImpact: input?.estimatedCostImpact ?? quantity * unitCost,
    stockMovementType: "ADJUSTMENT",
    transferVoucherId: response.transferVoucherId,
    financialPushStatus: response.transferVoucherId ? "Queued after approval" : "Not triggered until approval",
    auditLogId: null,
  };
}

function saveResult(result: AdjustmentResult) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage failures; navigation can still continue.
  }
}

export class ApiInventoryAdjustmentRepository implements InventoryAdjustmentRepository {
  async listSkus(): Promise<AdjustmentSkuOption[]> {
    const stock = await inventoryApi.currentStock();
    const bySku = new Map<string, AdjustmentSkuOption>();

    for (const item of stock) {
      if (item.locationCode !== "FACTORY-MAIN" || item.quantityG <= 0 || !isMainInventoryClassification(item.classification)) continue;
      const current = bySku.get(item.skuId);
      const batch = {
        id: `${item.locationCode || "LOCATION"}:${item.locationId}`,
        sourceLocationId: item.locationId,
        remainingGrams: item.quantityG,
        location: "Main Inventory" as const,
        batchCost: item.currentWacPerG,
      };

      if (current) {
        current.batches.push(batch);
      } else {
        bySku.set(item.skuId, {
          id: item.skuId,
          name: item.skuNameEn || item.skuCode,
          nameEn: item.skuNameEn || item.skuCode,
          nameAr: item.skuNameAr || item.skuNameEn || item.skuCode,
          currentWac: item.currentWacPerG,
          batches: [batch],
        });
      }
    }

    return Array.from(bySku.values());
  }

  async submit(input: SubmitAdjustmentInput): Promise<AdjustmentResult> {
    const sourceLocationId = input.batch?.sourceLocationId;
    if (!sourceLocationId) {
      throw new Error("Source location is required before submitting an adjustment.");
    }

    const response = await inventoryAdjustmentsApi.create({
      reasonCode: input.draft.reasonCode,
      sourceLocationId,
      notes: input.draft.notes || null,
      lines: [
        {
          skuId: input.sku.id,
          quantityG: input.quantity,
          notes: input.draft.notes || null,
        },
      ],
    });
    const result = toResult(response, input);
    saveResult(result);
    return result;
  }

  loadLastResult(): AdjustmentResult | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AdjustmentResult;
    } catch {
      return null;
    }
  }
}
