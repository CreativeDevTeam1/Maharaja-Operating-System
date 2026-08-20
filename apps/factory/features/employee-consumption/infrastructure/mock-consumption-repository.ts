import type {
  EmployeeConsumptionRepository,
  SubmitConsumptionInput,
} from "../application/consumption-service";
import type { ConsumptionLookups, ConsumptionResult, ConsumptionSkuOption } from "../domain/types";

const STORAGE_KEY = "maharaja_last_employee_consumption";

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

    const result: ConsumptionResult = {
      recordId,
      status: "Pending GM Approval",
      submittedBy: "Inventory Manager",
      submittedAt: submittedAt.toLocaleString("en-GB", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      decidedBy: null,
      decisionTime: null,
      rejectionReason: null,
      date: input.date,
      totalQuantity: input.totalQuantity,
      totalEstimatedCost: input.totalEstimatedCost,
      transferVoucherId: `EC-TV-${input.date.replaceAll("-", "")}-PENDING`,
      financialPushStatus: "Not triggered until approval",
      stockMovementId: null,
      lines: input.details.map(({ line, sku, quantity, estimatedCost }) => ({
        sku: sku.name,
        quantityGrams: quantity,
        classification: "EMPLOYEE_CONSUMPTION",
        wacCost: estimatedCost,
        notes: line.notes || "Daily authorized staff consumption",
        fefoBatch: sku.fefoBatch,
      })),
    };

    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      }
    } catch {
      // sessionStorage unavailable
    }

    return result;
  }

  loadLastResult(): ConsumptionResult | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ConsumptionResult;
    } catch {
      return null;
    }
  }
}
