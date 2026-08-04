import type { AuthPermission, PermissionCheck } from "@maharaja/auth";

export const factoryRoutes = {
  login: "/login",
  dashboard: "/dashboard",
  inventory: "/dashboard/inventory",
  kitchen: "/dashboard/kitchen",
  kitchenRequests: "/dashboard/kitchen/requests",
  kitchenDeliveries: "/dashboard/kitchen/deliveries",
  kitchenDiscrepancyReport: "/dashboard/kitchen/discrepancy-report",
  kitchenConsumption: "/dashboard/kitchen/consumption",
  kitchenAlerts: "/dashboard/kitchen/alerts",
  gmOperations: "/dashboard/general-manager/operations",
  gmAnalytics: "/dashboard/general-manager/analytics",
  adminRoles: "/dashboard/admin/roles",
  adminAudit: "/dashboard/admin/audit",
  adminHr: "/dashboard/admin/hr",
  adminDeadLetters: "/dashboard/admin/dead-letters",
  productionBatches: "/dashboard/production/batches",
  productionExceptions: "/dashboard/production/exceptions",
  recipes: "/dashboard/production/recipes",
  suppliers: "/dashboard/suppliers",
  skus: "/dashboard/skus",
  notifications: "/dashboard/notifications",
  financeDocuments: "/dashboard/inventory/documents-finance-status",
  goodsReceipt: "/dashboard/inventory/new-goods-receipt",
  savedGoodsReceipts: "/dashboard/inventory/goods-receipts",
  kitchenDispatch: "/dashboard/inventory/kitchen-dispatch-queue",
  branchDistribution: "/dashboard/inventory/branch-direct-distribution-queue",
  branchDiscrepancyReport: "/dashboard/inventory/branch-discrepancy-report",
  inventoryAdjustment: "/dashboard/inventory/inventory-adjustment",
  employeeConsumption: "/dashboard/inventory/employee-consumption-record",
  inventoryAlerts: "/dashboard/inventory/alerts-monitoring",
  kitchenStock: "/dashboard/kitchen/stock",
  kitchenPrep: "/dashboard/kitchen/prep",
  adminLocations: "/dashboard/admin/locations",
} as const;

export type FactoryRoute = (typeof factoryRoutes)[keyof typeof factoryRoutes];

export type FactoryRoutePolicy = {
  href: FactoryRoute | string;
  label: string;
  permission?: AuthPermission;
  check?: PermissionCheck;
};

export const protectedRoutes: FactoryRoutePolicy[] = [
  { href: factoryRoutes.dashboard, label: "Dashboard", check: { roles: ["general_manager", "inventory_manager", "kitchen_manager", "factory_admin"] } },
  { href: factoryRoutes.inventory, label: "Inventory", check: { roles: ["general_manager", "inventory_manager"] } },
  { href: factoryRoutes.kitchen, label: "Kitchen", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenRequests, label: "Kitchen Requests", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenDeliveries, label: "Kitchen Deliveries", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenConsumption, label: "Kitchen Consumption", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenAlerts, label: "Kitchen Alerts", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.gmOperations, label: "GM Operations", check: { roles: ["general_manager"] } },
  { href: factoryRoutes.gmAnalytics, label: "GM Analytics", check: { roles: ["general_manager"] } },
  { href: factoryRoutes.adminRoles, label: "Role Management", permission: "users.read" },
  { href: factoryRoutes.adminAudit, label: "Admin Audit", check: { roles: ["general_manager", "factory_admin", "inventory_manager"] } },
  { href: factoryRoutes.adminHr, label: "HR Administration", check: { roles: ["general_manager", "factory_admin"] } },
  { href: factoryRoutes.adminDeadLetters, label: "Dead-Letter Queue", check: { roles: ["general_manager", "factory_admin"] } },
  { href: factoryRoutes.productionBatches, label: "Production Batches", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.productionExceptions, label: "Yield & Discrepancies", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.recipes, label: "Recipes", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.suppliers, label: "Suppliers", permission: "suppliers.manage" },
  { href: factoryRoutes.skus, label: "SKUs", permission: "skus.manage" },
  { href: factoryRoutes.notifications, label: "Notifications", permission: "notifications.view" },
  { href: factoryRoutes.financeDocuments, label: "Finance Export Status", check: { roles: ["general_manager", "inventory_manager", "factory_admin"] } },
  { href: factoryRoutes.goodsReceipt, label: "New Goods Receipt", permission: "goods_receipts.record" },
  { href: factoryRoutes.savedGoodsReceipts, label: "Saved Goods Receipts", permission: "goods_receipts.record" },
  { href: factoryRoutes.employeeConsumption, label: "Employee Consumption", permission: "employee_consumption.submit" },
  { href: factoryRoutes.branchDistribution, label: "Branch Distribution", check: { roles: ["general_manager", "inventory_manager"] } },
  { href: factoryRoutes.kitchenStock, label: "Kitchen Stock", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenPrep, label: "Record Prep Loss", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.adminLocations, label: "Locations", check: { roles: ["general_manager", "factory_admin"] } },
];
