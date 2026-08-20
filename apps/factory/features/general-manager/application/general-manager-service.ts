import type { KitchenDiscrepancyDisposition } from "@maharaja/api/factory";
import type { GeneralManagerWorkspace } from "../domain/types";

export interface GeneralManagerRepository {
  getWorkspace(): Promise<GeneralManagerWorkspace>;
  approve(path: string): Promise<void>;
  approvePartial(path: string, approvedQtyByLineId: Record<string, number>, reason: string): Promise<void>;
  reject(path: string, reason: string): Promise<void>;
  closeDiscrepancy(path: string, resolutionNote: string, disposition?: KitchenDiscrepancyDisposition, createFollowUpRequest?: boolean): Promise<void>;
}

export class GeneralManagerService {
  constructor(private readonly repository: GeneralManagerRepository) {}

  getWorkspace() {
    return this.repository.getWorkspace();
  }

  approve(path: string) {
    return this.repository.approve(path);
  }

  approvePartial(path: string, approvedQtyByLineId: Record<string, number>, reason: string) {
    return this.repository.approvePartial(path, approvedQtyByLineId, reason);
  }

  reject(path: string, reason: string) {
    return this.repository.reject(path, reason);
  }

  closeDiscrepancy(path: string, resolutionNote: string, disposition?: KitchenDiscrepancyDisposition, createFollowUpRequest?: boolean) {
    return this.repository.closeDiscrepancy(path, resolutionNote, disposition, createFollowUpRequest);
  }
}
