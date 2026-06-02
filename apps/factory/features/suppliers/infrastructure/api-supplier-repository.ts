import { suppliersApi } from "../../../lib/api";
import type { SupplierRepository } from "../application/supplier-service";
import type { ListSuppliersParams, Supplier, SupplierCreate, SupplierUpdate } from "../domain/types";

export class ApiSupplierRepository implements SupplierRepository {
  async list(params?: ListSuppliersParams): Promise<Supplier[]> {
    return suppliersApi.list(params);
  }

  async create(data: SupplierCreate): Promise<Supplier> {
    return suppliersApi.create(data);
  }

  async update(id: string, data: SupplierUpdate): Promise<Supplier> {
    const updated = await suppliersApi.update(id, data);
    return updated?.id ? updated : suppliersApi.get(id);
  }

  async updateStatus(id: string, isActive: boolean): Promise<Supplier> {
    const updated = await suppliersApi.updateStatus(id, { isActive });
    return updated?.id ? updated : suppliersApi.get(id);
  }

  async deactivate(id: string): Promise<Supplier> {
    const updated = await suppliersApi.deactivate(id);
    return updated?.id ? updated : suppliersApi.get(id);
  }
}
