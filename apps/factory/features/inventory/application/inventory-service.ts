import type { InventoryWorkspaceOverview } from "../domain/types";

export interface FactoryInventoryRepository {
  getWorkspaceOverview(): Promise<InventoryWorkspaceOverview>;
}

export class FactoryInventoryService {
  constructor(private readonly repository: FactoryInventoryRepository) {}

  getWorkspaceOverview() {
    return this.repository.getWorkspaceOverview();
  }
}
