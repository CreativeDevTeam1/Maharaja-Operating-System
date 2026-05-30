import type { AdjustmentBatch, AdjustmentDraft, AdjustmentResult, AdjustmentSkuOption } from "../domain/types";

export type SubmitAdjustmentInput = {
  draft: AdjustmentDraft;
  sku: AdjustmentSkuOption;
  batch: AdjustmentBatch | undefined;
  quantity: number;
  estimatedCostImpact: number;
};

export interface InventoryAdjustmentRepository {
  listSkus(): Promise<AdjustmentSkuOption[]>;
  submit(input: SubmitAdjustmentInput): Promise<AdjustmentResult>;
  loadLastResult(): AdjustmentResult | null;
}

export class InventoryAdjustmentService {
  constructor(private readonly repository: InventoryAdjustmentRepository) {}

  listSkus() {
    return this.repository.listSkus();
  }

  submit(input: SubmitAdjustmentInput) {
    return this.repository.submit(input);
  }

  loadLastResult() {
    return this.repository.loadLastResult();
  }
}
