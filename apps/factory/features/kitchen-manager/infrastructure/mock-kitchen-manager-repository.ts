import type { KitchenManagerRepository } from "../application/kitchen-manager-service";
import type {
  KitchenAvailabilitySnapshot,
  KitchenManagerWorkspace,
  KitchenRequestChain,
} from "../domain/types";

export const kitchenManagerWorkspace: KitchenManagerWorkspace = {
  generatedAt: "2026-05-31 10:45",
  kitchenCount: 2,
  overdueRequestCount: 1,
  requestQueue: [
    {
      id: "KR-2038", areaLocationId: null, station: "Bakery line", skuSummary: "Flour Type 55, Butter, Heavy Cream",
      requestedGrams: 86000, approvedGrams: 74000, status: "Approved", neededBy: "Today 13:00",
      owner: "Main Kitchen Manager", assignedStaff: "Omar Hassan", createdAt: "Today 08:05", updatedAt: "Today 10:12",
      operationalNote: "Bakery service-window replenishment.",
      requestedItems: [
        { id: "KRL-2038-1", name: "Flour Type 55", requestedGrams: 60000, approvedGrams: 60000 },
        { id: "KRL-2038-2", name: "Butter", requestedGrams: 16000, approvedGrams: 10000 },
        { id: "KRL-2038-3", name: "Heavy Cream", requestedGrams: 10000, approvedGrams: 4000 },
      ],
    },
    {
      id: "KR-2037", areaLocationId: null, station: "Spice prep", skuSummary: "Saffron, Cardamom, Cinnamon",
      requestedGrams: 4200, approvedGrams: 0, status: "Pending approval", neededBy: "Today 12:00",
      owner: "Spices Kitchen Manager", createdAt: "Today 09:18", updatedAt: "Today 09:18",
      operationalNote: "High-value spices require GM approval.",
      requestedItems: [
        { id: "KRL-2037-1", name: "Saffron", requestedGrams: 200 },
        { id: "KRL-2037-2", name: "Cardamom", requestedGrams: 2000 },
        { id: "KRL-2037-3", name: "Cinnamon", requestedGrams: 2000 },
      ],
    },
    {
      id: "KR-2036", areaLocationId: null, station: "Cold desserts", skuSummary: "Cream Cheese, Yogurt, Pistachios",
      requestedGrams: 39000, approvedGrams: 18000, status: "Partially Fulfilled", neededBy: "Today 15:00",
      owner: "Main Kitchen Manager", assignedStaff: "Mariam Adel", createdAt: "Today 07:42", updatedAt: "Today 09:55",
      operationalNote: "Cream Cheese carton short by 1.5 kg.",
      requestedItems: [
        { id: "KRL-2036-1", name: "Cream Cheese", requestedGrams: 18000, approvedGrams: 9000 },
        { id: "KRL-2036-2", name: "Yogurt", requestedGrams: 15000, approvedGrams: 9000 },
        { id: "KRL-2036-3", name: "Pistachios", requestedGrams: 6000, approvedGrams: 0 },
      ],
    },
    {
      id: "KR-2035", areaLocationId: null, station: "Masala batch", skuSummary: "Cumin, Turmeric, Black Pepper",
      requestedGrams: 12000, approvedGrams: 12000, status: "Fulfilled", neededBy: "Today 09:00",
      owner: "Spices Kitchen Manager", assignedStaff: "Youssef Ali", createdAt: "Yesterday 16:20", updatedAt: "Today 08:44",
      requestedItems: [
        { id: "KRL-2035-1", name: "Cumin", requestedGrams: 5000, approvedGrams: 5000 },
        { id: "KRL-2035-2", name: "Turmeric", requestedGrams: 4000, approvedGrams: 4000 },
        { id: "KRL-2035-3", name: "Black Pepper", requestedGrams: 3000, approvedGrams: 3000 },
      ],
    },
  ],
  deliveries: [
    { id: "DL-KR-2038", requestId: "KR-2038", areaLocationId: null, dispatchedGrams: 74000, receivedGrams: 74000, varianceGrams: 0, status: "Confirmed", driverNote: "Delivered to bakery cold room", updatedAt: "10:20" },
    { id: "DL-KR-2036", requestId: "KR-2036", areaLocationId: null, dispatchedGrams: 18000, receivedGrams: 16500, varianceGrams: -1500, status: "Partial", driverNote: "Cream Cheese carton short by 1.5kg", updatedAt: "09:55" },
    { id: "DL-KR-2034", requestId: "KR-2034", areaLocationId: null, dispatchedGrams: 3200, receivedGrams: 0, varianceGrams: -3200, status: "Ready for confirmation", driverNote: "Waiting for Spices receiver", updatedAt: "09:30" },
  ],
  discrepancies: [],
  consumption: [
    { id: "KC-551", areaLocationId: null, sku: "Heavy Cream", plannedGrams: 42000, actualGrams: 43800, varianceGrams: 1800, batch: "B-3398", status: "Over plan" },
    { id: "KC-552", areaLocationId: null, sku: "Saffron Strands", plannedGrams: 620, actualGrams: 590, varianceGrams: -30, batch: "B-SF-091", status: "Under plan" },
    { id: "KC-553", areaLocationId: null, sku: "Flour Type 55", plannedGrams: 120000, actualGrams: 120000, varianceGrams: 0, batch: "B-FL-455", status: "On plan" },
  ],
  alerts: [
    { id: "KA-902", areaLocationId: null, priority: "Critical", title: "Saffron request blocked by GM approval", owner: "Spices Kitchen Manager", age: "48 min", linkedRecord: "KR-2037" },
    { id: "KA-901", areaLocationId: null, priority: "High", title: "Partial delivery variance requires receiver note", owner: "Main Kitchen Manager", age: "1 h 12 min", linkedRecord: "DL-KR-2036" },
    { id: "KA-900", areaLocationId: null, priority: "Medium", title: "Heavy Cream usage over plan by 1,800 g", owner: "Main Kitchen Manager", age: "2 h", linkedRecord: "KC-551" },
  ],
};

export class MockKitchenManagerRepository implements KitchenManagerRepository {
  async getWorkspace(): Promise<KitchenManagerWorkspace> {
    return kitchenManagerWorkspace;
  }

  async confirmDelivery(): Promise<void> {
    return undefined;
  }

  async approveRequest(): Promise<void> {
    return undefined;
  }

  async approvePartial(): Promise<void> {
    return undefined;
  }

  async rejectRequest(): Promise<void> {
    return undefined;
  }

  async submitDiscrepancyReport(): Promise<void> {
    return undefined;
  }

  /** Deliberately short: the fixture exists so the decision screen renders a shortfall. */
  async getAvailability(requestId: string): Promise<KitchenAvailabilitySnapshot> {
    return {
      requestId,
      checkedAt: "2026-05-31T10:45:00Z",
      lines: [
        { lineId: "KRL-2038-1", itemId: "SKU-1042", itemName: "Chicken breast", requestedG: 24_000, availableG: 16_500, shortfallG: 7_500 },
        { lineId: "KRL-2038-2", itemId: "SKU-2210", itemName: "Basmati rice", requestedG: 5_000, availableG: 5_000, shortfallG: 0 },
      ],
    };
  }

  async getChain(requestId: string): Promise<KitchenRequestChain> {
    return {
      rootRequestId: requestId,
      totalRequestedGrams: 24_000,
      totalApprovedGrams: 24_000,
      totalReceivedGrams: 16_500,
      nodes: [
        {
          id: requestId, parentRequestId: null, origin: "Manual", backorderSequence: 0,
          status: "Partially Fulfilled", rawStatus: "APPROVED_PARTIAL",
          submittedAt: "2026-05-31T08:05:00Z",
          requestedGrams: 24_000, approvedGrams: 16_500, receivedGrams: 16_500,
        },
        {
          id: `${requestId}-P1`, parentRequestId: requestId, origin: "Backorder", backorderSequence: 1,
          status: "Awaiting stock", rawStatus: "AWAITING_STOCK",
          submittedAt: "2026-05-31T10:45:00Z",
          requestedGrams: 7_500, approvedGrams: 0, receivedGrams: 0,
        },
      ],
    };
  }
}
