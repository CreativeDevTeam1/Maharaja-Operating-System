import type { KitchenManagerWorkspace } from "../domain/types";

export interface KitchenManagerRepository {
  getWorkspace(): Promise<KitchenManagerWorkspace>;
  confirmDelivery(requestId: string, receivedQtyByLineId: Record<string, number>): Promise<void>;
  approveRequest(requestId: string): Promise<void>;
  rejectRequest(requestId: string, reason: string): Promise<void>;
  submitDiscrepancyReport(requestId: string, notes: string, costImpact: number | null, files: File[]): Promise<void>;
}

export class KitchenManagerService {
  constructor(private readonly repository: KitchenManagerRepository) {}

  getWorkspace() {
    return this.repository.getWorkspace();
  }

  confirmDelivery(requestId: string, receivedQtyByLineId: Record<string, number>) {
    return this.repository.confirmDelivery(requestId, receivedQtyByLineId);
  }

  approveRequest(requestId: string) {
    return this.repository.approveRequest(requestId);
  }

  rejectRequest(requestId: string, reason: string) {
    return this.repository.rejectRequest(requestId, reason);
  }

  submitDiscrepancyReport(requestId: string, notes: string, costImpact: number | null, files: File[]) {
    return this.repository.submitDiscrepancyReport(requestId, notes, costImpact, files);
  }
}
