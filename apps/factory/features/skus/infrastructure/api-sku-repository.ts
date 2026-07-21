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

  async deactivate(id: string): Promise<void> {
    await skusApi.deactivate(id);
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

  async getActiveSuppliers(): Promise<SupplierOption[]> {
    try {
      const suppliers = await suppliersApi.list({ includeInactive: false });
      return suppliers.map((s) => ({ id: s.id, name: s.name }));
    } catch {
      return [];
    }
  }
}
