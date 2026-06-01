import type { GeneralManagerWorkspace } from "../domain/types";

export interface GeneralManagerRepository {
  getWorkspace(): Promise<GeneralManagerWorkspace>;
}

export class GeneralManagerService {
  constructor(private readonly repository: GeneralManagerRepository) {}

  getWorkspace() {
    return this.repository.getWorkspace();
  }
}
