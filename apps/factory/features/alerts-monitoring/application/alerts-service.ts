import type { AlertRow, AlertStatus } from "../domain/types";

export interface AlertsRepository {
  listAlerts(): Promise<AlertRow[]>;
  storeSelected(alert: AlertRow): void;
  loadSelected(): AlertRow | null;
}

export class AlertsService {
  constructor(private readonly repository: AlertsRepository) {}

  listAlerts() {
    return this.repository.listAlerts();
  }

  storeSelected(alert: AlertRow) {
    this.repository.storeSelected(alert);
  }

  loadSelected() {
    return this.repository.loadSelected();
  }

  updateStatus(alert: AlertRow, status: AlertStatus): AlertRow {
    return { ...alert, status };
  }
}
