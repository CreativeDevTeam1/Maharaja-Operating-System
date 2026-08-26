"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Supplier, SupplierCreate, SupplierUpdate } from "../domain/types";
import { SupplierService } from "./supplier-service";
import { ApiSupplierRepository } from "../infrastructure/api-supplier-repository";

const supplierService = new SupplierService(new ApiSupplierRepository());

export function useSuppliersList({ includeInactive }: { includeInactive: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = React.useMemo(() => ["suppliers", { includeInactive }] as const, [includeInactive]);

  const query = useQuery({
    queryKey,
    queryFn: () => supplierService.list({ includeInactive }),
  });

  const items = query.data ?? [];
  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load suppliers"
    : null;

  const create = React.useCallback(
    async (data: SupplierCreate) => {
      const created = await supplierService.create(data);
      queryClient.setQueryData<Supplier[]>(queryKey, (current) => [created, ...(current ?? [])]);
      return created;
    },
    [queryClient, queryKey],
  );

  const update = React.useCallback(
    async (id: string, data: SupplierUpdate) => {
      const updated = await supplierService.update(id, data);
      queryClient.setQueryData<Supplier[]>(queryKey, (current) =>
        (current ?? []).map((s) => (s.id === id ? updated : s)),
      );
      return updated;
    },
    [queryClient, queryKey],
  );

  const setStatus = React.useCallback(
    async (id: string, isActive: boolean) => {
      const updated = await supplierService.updateStatus(id, isActive);
      queryClient.setQueryData<Supplier[]>(queryKey, (current) =>
        includeInactive || updated.isActive
          ? (current ?? []).map((s) => (s.id === id ? updated : s))
          : (current ?? []).filter((s) => s.id !== id),
      );
      return updated;
    },
    [queryClient, queryKey, includeInactive],
  );

  const activate = React.useCallback((id: string) => setStatus(id, true), [setStatus]);

  const deactivate = React.useCallback((id: string) => setStatus(id, false), [setStatus]);

  return {
    items,
    status,
    error,
    create,
    update,
    activate,
    deactivate,
  };
}
