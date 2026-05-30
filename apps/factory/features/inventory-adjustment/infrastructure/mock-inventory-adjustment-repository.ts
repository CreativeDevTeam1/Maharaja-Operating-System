import type {
  InventoryAdjustmentRepository,
  SubmitAdjustmentInput,
} from "../application/inventory-adjustment-service";
import type { AdjustmentResult, AdjustmentSkuOption } from "../domain/types";

const STORAGE_KEY = "maharaja_last_inventory_adjustment";

const skuOptions: AdjustmentSkuOption[] = [
  {
    id: "sku-cream",
    name: "Heavy Cream",
    currentWac: 0.096,
    batches: [
      { id: "IB-CR-3398", remainingGrams: 18_000, location: "Main Inventory", batchCost: 0.094 },
      { id: "IB-CR-3412", remainingGrams: 26_000, location: "Main Inventory", batchCost: 0.098 },
    ],
  },
  {
    id: "sku-cheese",
    name: "Cream Cheese",
    currentWac: 0.128,
    batches: [
      { id: "IB-CC-3318", remainingGrams: 9_000, location: "Main Inventory", batchCost: 0.131 },
      { id: "IB-CC-3321", remainingGrams: 14_000, location: "Branch", batchCost: 0.126 },
    ],
  },
  {
    id: "sku-vanilla",
    name: "Vanilla Extract",
    currentWac: 0.42,
    batches: [{ id: "IB-VN-1022", remainingGrams: 2_300, location: "Main Inventory", batchCost: 0.44 }],
  },
];

export class MockInventoryAdjustmentRepository implements InventoryAdjustmentRepository {
  async listSkus() {
    return skuOptions;
  }

  async submit({ draft, sku, batch, quantity, estimatedCostImpact }: SubmitAdjustmentInput): Promise<AdjustmentResult> {
    const submittedAt = new Date();
    const adjustmentId = `ADJ-${submittedAt.getFullYear()}${String(submittedAt.getMonth() + 1).padStart(2, "0")}${String(submittedAt.getDate()).padStart(2, "0")}-${String(submittedAt.getTime()).slice(-5)}`;

    const result: AdjustmentResult = {
      adjustmentId,
      status: "Pending GM Approval",
      submittedBy: "Inventory Manager",
      submittedAt: submittedAt.toLocaleString("en-GB", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      decidedBy: null,
      decisionTime: null,
      rejectionReason: null,
      location: "Main Inventory",
      sku: sku.name,
      batchId: batch?.id ?? null,
      quantityGrams: quantity,
      reasonCode: draft.reasonCode,
      evidenceAttachment: draft.evidenceName,
      notes: draft.notes || "Inventory Manager stock adjustment submitted for GM review",
      currentWac: sku.currentWac,
      batchCost: batch?.batchCost ?? null,
      estimatedCostImpact,
      stockMovementType: "ADJUSTMENT",
      transferVoucherId: `ADJ-TV-${sku.id.toUpperCase()}-PENDING`,
      financialPushStatus: "Not triggered until approval",
      auditLogId: null,
    };

    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      }
    } catch {
      // sessionStorage unavailable
    }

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
