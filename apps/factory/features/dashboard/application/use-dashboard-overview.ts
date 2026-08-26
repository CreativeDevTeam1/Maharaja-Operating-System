"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@maharaja/auth";
import type { FactoryDashboardOverview } from "../domain/types";
import { createEmptyDashboardOverview, dashboardService } from "../infrastructure";

export function useDashboardOverview() {
  const { status: sessionStatus, user } = useSession();
  const emptyOverview = React.useMemo(() => createEmptyDashboardOverview(), []);
  const isGeneralManager = sessionStatus === "authenticated" && user?.role === "general_manager";

  const query = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: () => dashboardService.getOverview(),
    enabled: isGeneralManager,
  });

  if (sessionStatus === "authenticated" && user && user.role !== "general_manager") {
    return { status: "success" as const, data: emptyOverview, error: null };
  }

  if (sessionStatus === "loading" || !isGeneralManager) {
    return { status: "loading" as const, data: null, error: null };
  }

  if (query.isError) {
    return {
      status: "error" as const,
      data: null,
      error: query.error instanceof Error ? query.error.message : "Unable to load dashboard.",
    };
  }

  if (!query.data) {
    return { status: "loading" as const, data: null, error: null };
  }

  return { status: "success" as const, data: query.data, error: null };
}
