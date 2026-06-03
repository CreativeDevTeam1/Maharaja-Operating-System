import type { KitchenManagerWorkspace } from "../domain/types";

export interface KitchenManagerRepository {
  getWorkspace(): Promise<KitchenManagerWorkspace>;
  confirmDelivery(requestId: string, receivedQtyByLineId: Record<string, number>): Promise<void>;
}

export class KitchenManagerService {
  constructor(private readonly repository: KitchenManagerRepository) {}

  getWorkspace() {
    return this.repository.getWorkspace();
  }

  confirmDelivery(requestId: string, receivedQtyByLineId: Record<string, number>) {
    return this.repository.confirmDelivery(requestId, receivedQtyByLineId);
  }
}
