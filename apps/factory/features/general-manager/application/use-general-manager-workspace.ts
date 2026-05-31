"use client";

import { useMemo } from "react";
import type { GeneralManagerWorkspace } from "../domain/types";
import { MockGeneralManagerRepository } from "../infrastructure/mock-general-manager-repository";

export function useGeneralManagerWorkspace(): GeneralManagerWorkspace {
  return useMemo(() => new MockGeneralManagerRepository().getWorkspace(), []);
}
