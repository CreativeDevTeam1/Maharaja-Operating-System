"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Sku, SkuCreate, SkuUpdate } from "../domain/types";
import { SkuService } from "./sku-service";
import { ApiSkuRepository } from "../infrastructure/api-sku-repository";

const skuService = new SkuService(new ApiSkuRepository());

export function useSkusList({
  includeInactive,
  classification,
}: {
  includeInactive: boolean;
  classification: string | undefined;
}) {
  const queryClient = useQueryClient();
  const queryKey = React.useMemo(
    () => ["skus", { includeInactive, classification }] as const,
    [includeInactive, classification],
  );

  const query = useQuery({
    queryKey,
    queryFn: () => skuService.list({ includeInactive, classification }),
  });

  const items = query.data ?? [];
  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load SKUs"
    : null;

  const create = React.useCallback(
    async (data: SkuCreate) => {
      const created = await skuService.create(data);
      queryClient.setQueryData<Sku[]>(queryKey, (current) => [created, ...(current ?? [])]);
      return created;
    },
    [queryClient, queryKey],
  );

  const update = React.useCallback(
    async (id: string, data: SkuUpdate) => {
      const updated = await skuService.update(id, data);
      queryClient.setQueryData<Sku[]>(queryKey, (current) =>
        (current ?? []).map((s) => (s.id === id ? updated : s)),
      );
      return updated;
    },
    [queryClient, queryKey],
  );

  const setStatus = React.useCallback(
    async (id: string, isActive: boolean) => {
      const updated = await skuService.updateStatus(id, isActive);
      queryClient.setQueryData<Sku[]>(queryKey, (current) =>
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
