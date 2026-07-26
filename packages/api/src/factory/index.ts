import { ApiClient, type ClientConfig } from "../clients";
import {
  attachmentsApi,
  attendanceApi,
  authApi,
  branchRequestsApi,
  deadLettersApi,
  employeesApi,
  employeeConsumptionsApi,
  factoryAdminApi,
  fingerprintDevicesApi,
  goodsReceiptsApi,
  inventoryAdjustmentsApi,
  inventoryApi,
  kitchenRequestsApi,
  kitchenStockApi,
  kitchenTransfersApi,
  locationsApi,
  notificationsApi,
  productionBatchesApi,
  recipesApi,
  reportExportApi,
  shiftAssignmentsApi,
  shiftsApi,
  skusApi,
  suppliersApi,
  usersApi,
} from "./services";

export * from "./dto";
export {
  attachmentsApi,
  attendanceApi,
  authApi,
  branchRequestsApi,
  deadLettersApi,
  employeesApi,
  employeeConsumptionsApi,
  factoryAdminApi,
  fingerprintDevicesApi,
  goodsReceiptsApi,
  inventoryAdjustmentsApi,
  inventoryApi,
  kitchenRequestsApi,
  kitchenStockApi,
  kitchenTransfersApi,
  locationsApi,
  notificationsApi,
  productionBatchesApi,
  recipesApi,
  reportExportApi,
  shiftAssignmentsApi,
  shiftsApi,
  suppliersApi,
  skusApi,
  usersApi,
} from "./services";
export type {
  AttachmentsApi,
  AttendanceApi,
  AuthApi,
  BranchRequestsApi,
  DeadLettersApi,
  EmployeesApi,
  EmployeeConsumptionsApi,
  FactoryAdminApi,
  FingerprintDevicesApi,
  GoodsReceiptsApi,
  InventoryAdjustmentsApi,
  InventoryApi,
  KitchenRequestsApi,
  KitchenTransfersApi,
  LocationsApi,
  NotificationsApi,
  ProductionBatchesApi,
  RecipesApi,
  ReportExportApi,
  ShiftAssignmentsApi,
  ShiftsApi,
  SuppliersApi,
  SkusApi,
  UsersApi,
} from "./services";

/**
 * Convenience builder that wires a single ApiClient against every Factory
 * service group. Apps typically call this once at module-load and export the
 * `factoryApi` instance as a singleton.
 *
 * @example
 *   export const factoryApi = createFactoryApi({
 *     baseUrl: process.env.NEXT_PUBLIC_FACTORY_API ?? "http://localhost:5000",
 *     getToken: () => localStorage.getItem("maharaja_token"),
 *   });
 */
export function createFactoryApi(config: ClientConfig) {
  const client = new ApiClient(config);
  return {
    client,
    attachments: attachmentsApi(client),
    auth: authApi(client),
    admin: factoryAdminApi(client),
    attendance: attendanceApi(client),
    branchRequests: branchRequestsApi(client),
    deadLetters: deadLettersApi(client),
    employees: employeesApi(client),
    employeeConsumptions: employeeConsumptionsApi(client),
    fingerprintDevices: fingerprintDevicesApi(client),
    goodsReceipts: goodsReceiptsApi(client),
    inventoryAdjustments: inventoryAdjustmentsApi(client),
    inventory: inventoryApi(client),
    kitchenRequests: kitchenRequestsApi(client),
    kitchenTransfers: kitchenTransfersApi(client),
    kitchenStock: kitchenStockApi(client),
    locations: locationsApi(client),
    notifications: notificationsApi(client),
    productionBatches: productionBatchesApi(client),
    recipes: recipesApi(client),
    reportExport: reportExportApi(client),
    shiftAssignments: shiftAssignmentsApi(client),
    shifts: shiftsApi(client),
    suppliers: suppliersApi(client),
    skus: skusApi(client),
    users: usersApi(client),
  };
}

export type FactoryApi = ReturnType<typeof createFactoryApi>;
