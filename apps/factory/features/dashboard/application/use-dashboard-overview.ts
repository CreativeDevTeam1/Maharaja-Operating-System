"use client";

import * as React from "react";
import type { FactoryDashboardOverview } from "../domain/types";
import { FactoryDashboardService } from "./dashboard-service";
import { MockFactoryDashboardRepository } from "../infrastructure/mock-dashboard-repository";

const dashboardService = new FactoryDashboardService(new MockFactoryDashboardRepository());

type DashboardState =
  | { status: "loading"; data: null; error: null }
  | { status: "error"; data: null; error: string }
  | { status: "success"; data: FactoryDashboardOverview; error: null };

export function useDashboardOverview() {
  const [state, setState] = React.useState<DashboardState>({
    status: "loading",
    data: null,
    error: null,
  });

  React.useEffect(() => {
    let active = true;

    dashboardService
      .getOverview()
      .then((data) => {
        if (active) setState({ status: "success", data, error: null });
      })
      .catch((error) => {
        if (active) {
          setState({
            status: "error",
            data: null,
            error: error instanceof Error ? error.message : "Unable to load dashboard.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
