/**
 * Alerts monitoring — composition root.
 *
 * Swap `ApiAlertsRepository` for `MockAlertsRepository` to run on demo data.
 * Hooks import `alertsService` from here.
 */
import { AlertsService } from "../application/alerts-service";
import { ApiAlertsRepository } from "./api-alerts-repository";

export const alertsService = new AlertsService(new ApiAlertsRepository());
