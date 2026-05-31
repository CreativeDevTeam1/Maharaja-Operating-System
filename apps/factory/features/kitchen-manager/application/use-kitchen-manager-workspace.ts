"use client";

import { useMemo, type ReactNode } from "react";
import type { KitchenManagerWorkspace } from "../domain/types";
import { MockKitchenManagerRepository } from "../infrastructure/mock-kitchen-manager-repository";

export type KitchenManagerScreenSpec = {
  title: string;
  description: string;
  children?: ReactNode;
};

export function useKitchenManagerWorkspace(): KitchenManagerWorkspace {
  return useMemo(() => new MockKitchenManagerRepository().getWorkspace(), []);
}
