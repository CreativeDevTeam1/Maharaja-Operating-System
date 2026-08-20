import type { ListSkusParams, Sku, SkuCreate, SkuUpdate, SupplierOption, UnitOfMeasureDefinition } from "../domain/types";

export interface SkuRepository {
  list(params?: ListSkusParams): Promise<Sku[]>;
  create(data: SkuCreate): Promise<Sku>;
  update(id: string, data: SkuUpdate): Promise<Sku>;
  updateStatus(id: string, isActive: boolean): Promise<Sku>;
  deactivate(id: string): Promise<Sku>;
}

export interface SkuLookupsRepository {
  getClassifications(): Promise<string[]>;
  getUnitsOfMeasure(): Promise<UnitOfMeasureDefinition[]>;
  getActiveSuppliers(): Promise<SupplierOption[]>;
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

  getClassifications() {
    return this.repository.getClassifications();
  }

  getUnitsOfMeasure() {
    return this.repository.getUnitsOfMeasure();
  }

  getActiveSuppliers() {
    return this.repository.getActiveSuppliers();
  }
}
