import type { ListSkusParams, Sku, SkuCategory, SkuCreate, SkuUpdate, UnitOfMeasureDefinition } from "../domain/types";

export interface SkuRepository {
  list(params?: ListSkusParams): Promise<Sku[]>;
  create(data: SkuCreate): Promise<Sku>;
  update(id: string, data: SkuUpdate): Promise<Sku>;
  updateStatus(id: string, isActive: boolean): Promise<Sku>;
  deactivate(id: string): Promise<Sku>;
}

export interface SkuLookupsRepository {
  getUnitsOfMeasure(): Promise<UnitOfMeasureDefinition[]>;
  getCategories(): Promise<SkuCategory[]>;
}

export class SkuService {
  constructor(private readonly repository: SkuRepository) {}

  list(params?: ListSkusParams) {
    return this.repository.list(params);
  }

  create(data: SkuCreate) {
    return this.repository.create(data);
  }

  update(id: string, data: SkuUpdate) {
    return this.repository.update(id, data);
  }

  updateStatus(id: string, isActive: boolean) {
    return this.repository.updateStatus(id, isActive);
  }

  deactivate(id: string) {
    return this.repository.deactivate(id);
  }
}

export class SkuLookupsService {
  constructor(private readonly repository: SkuLookupsRepository) {}

  getUnitsOfMeasure() {
    return this.repository.getUnitsOfMeasure();
  }

  getCategories() {
    return this.repository.getCategories();
  }

}
