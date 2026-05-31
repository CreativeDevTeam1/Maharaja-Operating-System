"use client";

import * as React from "react";
import type { KitchenManagerWorkspace } from "../domain/types";
import { KitchenManagerService } from "./kitchen-manager-service";
import { MockKitchenManagerRepository } from "../infrastructure/mock-kitchen-manager-repository";

const kitchenManagerService = new KitchenManagerService(new MockKitchenManagerRepository());

export type KitchenManagerWorkspaceState =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: KitchenManagerWorkspace; error: null }
  | { status: "error"; data: null; error: string };

export function useKitchenManagerWorkspace(): KitchenManagerWorkspaceState {
  const [state, setState] = React.useState<KitchenManagerWorkspaceState>({
    status: "loading",
    data: null,
    error: null,
  });

  React.useEffect(() => {
    let cancelled = false;
    kitchenManagerService
      .getWorkspace()
      .then((data) => {
        if (cancelled) return;
        setState({ status: "ready", data, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({
          status: "error",
          data: null,
          error: cause instanceof Error ? cause.message : "Failed to load kitchen workspace",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
