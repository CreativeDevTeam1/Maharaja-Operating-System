import type { ListSuppliersParams, Supplier, SupplierCreate, SupplierUpdate } from "../domain/types";

export interface SupplierRepository {
  list(params?: ListSuppliersParams): Promise<Supplier[]>;
  create(data: SupplierCreate): Promise<Supplier>;
  update(id: string, data: SupplierUpdate): Promise<Supplier>;
  updateStatus(id: string, isActive: boolean): Promise<Supplier>;
  deactivate(id: string): Promise<Supplier>;
}

export class SupplierService {
  constructor(private readonly repository: SupplierRepository) {}

  list(params?: ListSuppliersParams) {
    return this.repository.list(params);
  }

  create(data: SupplierCreate) {
    return this.repository.create(data);
  }

  update(id: string, data: SupplierUpdate) {
    return this.repository.update(id, data);
  }

  updateStatus(id: string, isActive: boolean) {
    return this.repository.updateStatus(id, isActive);
  }

  deactivate(id: string) {
    return this.repository.deactivate(id);
  }
}
