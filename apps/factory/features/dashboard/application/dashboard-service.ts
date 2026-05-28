import type { FactoryDashboardOverview } from "../domain/types";

export interface FactoryDashboardRepository {
  getOverview(): Promise<FactoryDashboardOverview>;
}

export class FactoryDashboardService {
  constructor(private readonly repository: FactoryDashboardRepository) {}

  getOverview() {
    return this.repository.getOverview();
  }
}
