"use client";

import { useQuery } from "@tanstack/react-query";
import { FactoryInventoryService } from "./inventory-service";
import { ApiFactoryInventoryRepository } from "../infrastructure/api-inventory-repository";

const inventoryService = new FactoryInventoryService(new ApiFactoryInventoryRepository());

export function useInventoryWorkspace() {
  const query = useQuery({
    queryKey: ["inventory-workspace"],
    queryFn: () => inventoryService.getWorkspaceOverview(),
  });

  if (query.isLoading) return { status: "loading" as const, data: null, error: null };
  if (query.isError) {
    return {
      status: "error" as const,
      data: null,
      error: query.error instanceof Error ? query.error.message : "Unable to load inventory workspace.",
    };
  }
  return { status: "success" as const, data: query.data!, error: null };
}
