import type { AdminAnalyticsResponse } from "@maharaja/api/factory";

export const emptyAdminAnalyticsResponse: AdminAnalyticsResponse = {
  currency: "EGP",
  periods: [],
  approvalStatus: [],
  inventoryByLocation: [],
  performanceByArea: [],
};
