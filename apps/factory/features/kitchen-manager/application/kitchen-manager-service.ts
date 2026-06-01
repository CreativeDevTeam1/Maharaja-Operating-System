import type { KitchenManagerWorkspace } from "../domain/types";

export interface KitchenManagerRepository {
  getWorkspace(): Promise<KitchenManagerWorkspace>;
}

export class KitchenManagerService {
  constructor(private readonly repository: KitchenManagerRepository) {}

  getWorkspace() {
    return this.repository.getWorkspace();
  }
}
