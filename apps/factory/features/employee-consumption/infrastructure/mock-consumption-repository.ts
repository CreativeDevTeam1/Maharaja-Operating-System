import type {
  EmployeeConsumptionRepository,
  SubmitConsumptionInput,
} from "../application/consumption-service";
import type { ConsumptionLookups, ConsumptionResult, ConsumptionSkuOption } from "../domain/types";

const skuOptions: ConsumptionSkuOption[] = [
  {
    id: "sku-water",
    name: "Staff Water 500ml",
    allowsEmployeeConsumption: true,
    availableUnexpiredGrams: 86_000,
    currentWac: 0.004,
    fefoBatch: "EC-B-1021 / expires 2026-08-01",
    expiredSkipped: 0,
    locationId: "loc-factory-main",
    locationCode: "FACTORY-MAIN",
  },
  {
    id: "sku-meal",
    name: "Staff Meal Pack",
    allowsEmployeeConsumption: true,
    availableUnexpiredGrams: 42_000,
    currentWac: 0.018,
    fefoBatch: "EC-B-1044 / expires 2026-05-30",
    expiredSkipped: 1,
    locationId: "loc-factory-main",
    locationCode: "FACTORY-MAIN",
  },
  {
    id: "sku-saffron",
    name: "Saffron Strands",
    allowsEmployeeConsumption: false,
    availableUnexpiredGrams: 900,
    currentWac: 8.5,
    fefoBatch: "RAW-B-1190 / expires 2027-01-18",
    expiredSkipped: 0,
    locationId: "loc-factory-main",
    locationCode: "FACTORY-MAIN",
  },
];

export function newConsumptionLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2);
}

export class MockEmployeeConsumptionRepository implements EmployeeConsumptionRepository {
  async getLookups(): Promise<ConsumptionLookups> {
    return { skus: skuOptions };
  }

  async submit(input: SubmitConsumptionInput): Promise<ConsumptionResult> {
    const submittedAt = new Date();
    const recordId = `EC-${submittedAt.getFullYear()}${String(submittedAt.getMonth() + 1).padStart(2, "0")}${String(submittedAt.getDate()).padStart(2, "0")}-${String(submittedAt.getTime()).slice(-5)}`;

    void input;
    return { recordId };
  }
}
