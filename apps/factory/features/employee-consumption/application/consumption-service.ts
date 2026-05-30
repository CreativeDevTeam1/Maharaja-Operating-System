import type { ConsumptionLineDetail } from "../domain/calculations";
import type { ConsumptionLookups, ConsumptionResult } from "../domain/types";

export type SubmitConsumptionInput = {
  date: string;
  details: ConsumptionLineDetail[];
  totalQuantity: number;
  totalEstimatedCost: number;
};

export interface EmployeeConsumptionRepository {
  getLookups(): Promise<ConsumptionLookups>;
  submit(input: SubmitConsumptionInput): Promise<ConsumptionResult>;
  loadLastResult(): ConsumptionResult | null;
}

export class EmployeeConsumptionService {
  constructor(private readonly repository: EmployeeConsumptionRepository) {}

  getLookups() {
    return this.repository.getLookups();
  }

  submit(input: SubmitConsumptionInput) {
    return this.repository.submit(input);
  }

  loadLastResult() {
    return this.repository.loadLastResult();
  }
}
