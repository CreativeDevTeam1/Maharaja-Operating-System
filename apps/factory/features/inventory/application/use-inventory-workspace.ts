"use client";

import * as React from "react";
import type { InventoryWorkspaceOverview } from "../domain/types";
import { FactoryInventoryService } from "./inventory-service";
import { MockFactoryInventoryRepository } from "../infrastructure/mock-inventory-repository";

const inventoryService = new FactoryInventoryService(new MockFactoryInventoryRepository());

type InventoryWorkspaceState =
  | { status: "loading"; data: null; error: null }
  | { status: "error"; data: null; error: string }
  | { status: "success"; data: InventoryWorkspaceOverview; error: null };

export function useInventoryWorkspace() {
  const [state, setState] = React.useState<InventoryWorkspaceState>({
    status: "loading",
    data: null,
    error: null,
  });

  React.useEffect(() => {
    let active = true;

    inventoryService
      .getWorkspaceOverview()
      .then((data) => {
        if (active) setState({ status: "success", data, error: null });
      })
      .catch((error) => {
        if (active) {
          setState({
            status: "error",
            data: null,
            error: error instanceof Error ? error.message : "Unable to load inventory workspace.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
