"use client";

import * as React from "react";
import { useSession } from "@maharaja/auth";
import type { FactoryDashboardOverview } from "../domain/types";
import { createEmptyDashboardOverview, dashboardService } from "../infrastructure";

type DashboardState =
  | { status: "loading"; data: null; error: null }
  | { status: "error"; data: null; error: string }
  | { status: "success"; data: FactoryDashboardOverview; error: null };

export function useDashboardOverview() {
  const { status, user } = useSession();
  const emptyOverview = React.useMemo(() => createEmptyDashboardOverview(), []);
  const [state, setState] = React.useState<DashboardState>({
    status: "loading",
    data: null,
    error: null,
  });

  React.useEffect(() => {
    let active = true;

    if (status === "loading") {
      return () => {
        active = false;
      };
    }

    if (status !== "authenticated" || !user || user.role !== "general_manager") {
      return () => {
        active = false;
      };
    }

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
  }, [status, user]);

  if (status === "authenticated" && user && user.role !== "general_manager") {
    return { status: "success", data: emptyOverview, error: null } satisfies DashboardState;
  }

  return state;
}
