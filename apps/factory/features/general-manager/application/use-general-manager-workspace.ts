"use client";

import * as React from "react";
import type { GeneralManagerWorkspace } from "../domain/types";
import { GeneralManagerService } from "./general-manager-service";
import { MockGeneralManagerRepository } from "../infrastructure/mock-general-manager-repository";

const generalManagerService = new GeneralManagerService(new MockGeneralManagerRepository());

export type GeneralManagerWorkspaceState =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: GeneralManagerWorkspace; error: null }
  | { status: "error"; data: null; error: string };

export function useGeneralManagerWorkspace(): GeneralManagerWorkspaceState {
  const [state, setState] = React.useState<GeneralManagerWorkspaceState>({
    status: "loading",
    data: null,
    error: null,
  });

  React.useEffect(() => {
    let cancelled = false;
    generalManagerService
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
          error: cause instanceof Error ? cause.message : "Failed to load general manager workspace",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
