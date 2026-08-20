import { skusApi, suppliersApi } from "../../../lib/api";
import type { SkuLookupsRepository, SkuRepository } from "../application/sku-service";
import { DEFAULT_CLASSIFICATIONS } from "../domain/types";
import type { ListSkusParams, Sku, SkuCreate, SkuUpdate, SupplierOption } from "../domain/types";

export class ApiSkuRepository implements SkuRepository {
  async list(params?: ListSkusParams): Promise<Sku[]> {
    return skusApi.list(params);
  }

  async create(data: SkuCreate): Promise<Sku> {
    return skusApi.create(data);
  }

  async update(id: string, data: SkuUpdate): Promise<Sku> {
    await skusApi.update(id, data);
    return skusApi.get(id);
  }

  async updateStatus(id: string, isActive: boolean): Promise<Sku> {
    const updated = await skusApi.updateStatus(id, { isActive });
    return updated?.id ? updated : skusApi.get(id);
  }

  async deactivate(id: string): Promise<Sku> {
    const updated = await skusApi.deactivate(id);
    return updated?.id ? updated : skusApi.get(id);
  }
}

export class ApiSkuLookupsRepository implements SkuLookupsRepository {
  async getClassifications(): Promise<string[]> {
    try {
      return await skusApi.classifications();
    } catch {
      return [...DEFAULT_CLASSIFICATIONS];
    }
  }

  async getUnitsOfMeasure() {
    try {
      return await skusApi.unitsOfMeasure();
    } catch {
      return [];
    }
  }

  async getActiveSuppliers(): Promise<SupplierOption[]> {
    try {
      const suppliers = await suppliersApi.list({ includeInactive: false });
      return suppliers.map((s) => ({ id: s.id, name: s.name }));
    } catch {
      return [];
    }
  }
}
