import type { KitchenManagerRepository } from "../application/kitchen-manager-service";
import type { KitchenManagerWorkspace } from "../domain/types";

export const kitchenManagerWorkspace: KitchenManagerWorkspace = {
  generatedAt: "2026-05-31 10:45",
  kpis: [
    { id: "pending", iconKey: "requests", label: "Pending requests", value: "8", sub: "4 Main Kitchen / 4 Spices", tone: "warning" },
    { id: "approved", iconKey: "approved", label: "Approved for dispatch", value: "6", sub: "Awaiting inventory issue", tone: "info" },
    { id: "deliveries", iconKey: "deliveries", label: "Delivery confirmations", value: "5", sub: "2 require variance notes", tone: "danger" },
    { id: "sla", iconKey: "sla", label: "Request SLA risk", value: "3", sub: "Needed within 2 hours", tone: "danger" },
  ],
  requestQueue: [
    {
      id: "KR-2038", area: "Main Kitchen", station: "Bakery line", skuSummary: "Flour Type 55, Butter, Heavy Cream",
      requestedGrams: 86000, approvedGrams: 74000, status: "APPROVED_PARTIAL", priority: "High", neededBy: "Today 13:00",
      owner: "Main Kitchen Manager", assignedStaff: "Omar Hassan", createdAt: "Today 08:05", updatedAt: "Today 10:12",
      operationalNote: "Bakery service-window replenishment.",
      requestedItems: [
        { id: "KRL-2038-1", name: "Flour Type 55", requestedGrams: 60000, approvedGrams: 60000 },
        { id: "KRL-2038-2", name: "Butter", requestedGrams: 16000, approvedGrams: 10000 },
        { id: "KRL-2038-3", name: "Heavy Cream", requestedGrams: 10000, approvedGrams: 4000 },
      ],
    },
    {
      id: "KR-2037", area: "Spices", station: "Spice prep", skuSummary: "Saffron, Cardamom, Cinnamon",
      requestedGrams: 4200, approvedGrams: 0, status: "SUBMITTED", priority: "Critical", neededBy: "Today 12:00",
      owner: "Spices Kitchen Manager", createdAt: "Today 09:18", updatedAt: "Today 09:18",
      operationalNote: "High-value spices require GM approval.",
      requestedItems: [
        { id: "KRL-2037-1", name: "Saffron", requestedGrams: 200 },
        { id: "KRL-2037-2", name: "Cardamom", requestedGrams: 2000 },
        { id: "KRL-2037-3", name: "Cinnamon", requestedGrams: 2000 },
      ],
    },
    {
      id: "KR-2036", area: "Main Kitchen", station: "Cold desserts", skuSummary: "Cream Cheese, Yogurt, Pistachios",
      requestedGrams: 39000, approvedGrams: 18000, status: "DISPATCHED", priority: "Medium", neededBy: "Today 15:00",
      owner: "Main Kitchen Manager", assignedStaff: "Mariam Adel", createdAt: "Today 07:42", updatedAt: "Today 09:55",
      operationalNote: "Cream Cheese carton short by 1.5 kg.",
      requestedItems: [
        { id: "KRL-2036-1", name: "Cream Cheese", requestedGrams: 18000, approvedGrams: 9000 },
        { id: "KRL-2036-2", name: "Yogurt", requestedGrams: 15000, approvedGrams: 9000 },
        { id: "KRL-2036-3", name: "Pistachios", requestedGrams: 6000, approvedGrams: 0 },
      ],
    },
    {
      id: "KR-2035", area: "Spices", station: "Masala batch", skuSummary: "Cumin, Turmeric, Black Pepper",
      requestedGrams: 12000, approvedGrams: 12000, status: "RECEIVED", priority: "Medium", neededBy: "Today 09:00",
      owner: "Spices Kitchen Manager", assignedStaff: "Youssef Ali", createdAt: "Yesterday 16:20", updatedAt: "Today 08:44",
      requestedItems: [
        { id: "KRL-2035-1", name: "Cumin", requestedGrams: 5000, approvedGrams: 5000 },
        { id: "KRL-2035-2", name: "Turmeric", requestedGrams: 4000, approvedGrams: 4000 },
        { id: "KRL-2035-3", name: "Black Pepper", requestedGrams: 3000, approvedGrams: 3000 },
      ],
    },
  ],
  deliveries: [
    { id: "DL-KR-2038", requestId: "KR-2038", area: "Main Kitchen", dispatchedGrams: 74000, receivedGrams: 74000, varianceGrams: 0, status: "Confirmed", driverNote: "Delivered to bakery cold room", updatedAt: "10:20" },
    { id: "DL-KR-2036", requestId: "KR-2036", area: "Main Kitchen", dispatchedGrams: 18000, receivedGrams: 16500, varianceGrams: -1500, status: "Partial", driverNote: "Cream Cheese carton short by 1.5kg", updatedAt: "09:55" },
    { id: "DL-KR-2034", requestId: "KR-2034", area: "Spices", dispatchedGrams: 3200, receivedGrams: 0, varianceGrams: -3200, status: "Ready for confirmation", driverNote: "Waiting for Spices receiver", updatedAt: "09:30" },
  ],
  discrepancies: [],
  consumption: [
    { id: "KC-551", area: "Main Kitchen", sku: { en: "Heavy Cream", ar: "كريمة ثقيلة" }, plannedGrams: 42000, actualGrams: 43800, varianceGrams: 1800, batch: "B-3398", status: "Over plan" },
    { id: "KC-552", area: "Spices", sku: { en: "Saffron Strands", ar: "خيوط زعفران" }, plannedGrams: 620, actualGrams: 590, varianceGrams: -30, batch: "B-SF-091", status: "Under plan" },
    { id: "KC-553", area: "Main Kitchen", sku: { en: "Flour Type 55", ar: "دقيق نوع 55" }, plannedGrams: 120000, actualGrams: 120000, varianceGrams: 0, batch: "B-FL-455", status: "On plan" },
  ],
  alerts: [
    {
      id: "KA-902", area: "Spices", priority: "Critical",
      title: { en: "Request blocked awaiting GM approval", ar: "طلب متوقف بانتظار اعتماد المدير العام" },
      owner: { en: "General Manager", ar: "المدير العام" },
      age: "48 min", linkedRecord: "KR-2037", linkedHref: "/dashboard/kitchen/requests",
    },
    {
      id: "KA-901", area: "Main Kitchen", priority: "High",
      title: { en: "Delivery discrepancy awaiting closure", ar: "تباين تسليم بانتظار الإغلاق" },
      owner: { en: "Kitchen Manager", ar: "مدير المطبخ" },
      age: "1 h 12 min", linkedRecord: "DL-KR-2036", linkedHref: "/dashboard/kitchen/deliveries",
    },
    {
      id: "KA-900", area: "Main Kitchen", priority: "Medium",
      title: { en: "Batch ingredient deviation not yet acknowledged", ar: "انحراف مكونات الدفعة لم يُقر بعد" },
      owner: { en: "Kitchen Manager", ar: "مدير المطبخ" },
      age: "2 h", linkedRecord: "KC-551", linkedHref: "/dashboard/production/exceptions",
    },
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

  async rejectRequest(): Promise<void> {
    return undefined;
  }

  async submitDiscrepancyReport(): Promise<void> {
    return undefined;
  }
}
