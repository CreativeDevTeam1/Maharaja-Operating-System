/**
 * Dashboard — composition root.
 *
 * The ONE place that decides which repository backs the dashboard. Swap the
 * line below for `MockFactoryDashboardRepository` to run on demo data; hooks
 * and UI stay untouched.
 */
import { FactoryDashboardService } from "../application/dashboard-service";
import { ApiFactoryDashboardRepository } from "./api-dashboard-repository";

export { createEmptyDashboardOverview } from "./api-dashboard-repository";

export const dashboardService = new FactoryDashboardService(new ApiFactoryDashboardRepository());
