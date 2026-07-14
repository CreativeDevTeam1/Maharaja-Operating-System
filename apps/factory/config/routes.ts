import type { AuthPermission, PermissionCheck } from "@maharaja/auth";

export const factoryRoutes = {
  login: "/login",
  dashboard: "/dashboard",
  inventory: "/dashboard/inventory",
  kitchen: "/dashboard/kitchen",
  kitchenRequests: "/dashboard/kitchen/requests",
  kitchenNewRequest: "/dashboard/kitchen/new-request",
  kitchenDeliveries: "/dashboard/kitchen/deliveries",
  kitchenConsumption: "/dashboard/kitchen/consumption",
  kitchenAlerts: "/dashboard/kitchen/alerts",
  generalManager: "/dashboard/general-manager",
  gmApprovals: "/dashboard/general-manager/approvals",
  gmOperations: "/dashboard/general-manager/operations",
  gmAnalytics: "/dashboard/general-manager/analytics",
  gmGovernance: "/dashboard/general-manager/governance",
  adminUsers: "/dashboard/admin/users",
  adminAudit: "/dashboard/admin/audit",
  adminHr: "/dashboard/admin/hr",
  adminDeadLetters: "/dashboard/admin/dead-letters",
  productionBatches: "/dashboard/production/batches",
  recipes: "/dashboard/production/recipes",
  suppliers: "/dashboard/suppliers",
  skus: "/dashboard/skus",
  notifications: "/dashboard/notifications",
  financeDocuments: "/dashboard/inventory/documents-finance-status",
  goodsReceipt: "/dashboard/inventory/new-goods-receipt",
  kitchenDispatch: "/dashboard/inventory/kitchen-dispatch-queue",
  branchDistribution: "/dashboard/inventory/branch-direct-distribution-queue",
  inventoryAdjustment: "/dashboard/inventory/inventory-adjustment",
  employeeConsumption: "/dashboard/inventory/employee-consumption-record",
  inventoryAlerts: "/dashboard/inventory/alerts-monitoring",
  branchRequests: "/dashboard/inventory/branch-requests",
  kitchenStock: "/dashboard/kitchen/stock",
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
  { href: factoryRoutes.dashboard, label: "Dashboard", check: { roles: ["general_manager", "inventory_manager", "kitchen_manager"] } },
  { href: factoryRoutes.inventory, label: "Inventory", check: { roles: ["general_manager", "inventory_manager"] } },
  { href: factoryRoutes.kitchen, label: "Kitchen", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenRequests, label: "Kitchen Requests", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenNewRequest, label: "New Kitchen Request", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenDeliveries, label: "Kitchen Deliveries", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenConsumption, label: "Kitchen Consumption", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.kitchenAlerts, label: "Kitchen Alerts", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.generalManager, label: "General Manager", check: { roles: ["general_manager"] } },
  { href: factoryRoutes.gmApprovals, label: "Unified Approval Queue", check: { anyOf: ["adjustments.approve", "employee_consumption.approve"] } },
  { href: factoryRoutes.gmOperations, label: "GM Operations", check: { roles: ["general_manager"] } },
  { href: factoryRoutes.gmAnalytics, label: "GM Analytics", check: { roles: ["general_manager"] } },
  { href: factoryRoutes.gmGovernance, label: "GM Governance", permission: "roles.manage" },
  { href: factoryRoutes.adminUsers, label: "Users Management", permission: "users.read" },
  { href: factoryRoutes.adminAudit, label: "Admin Audit", check: { roles: ["general_manager", "factory_admin", "inventory_manager"] } },
  { href: factoryRoutes.adminHr, label: "HR Administration", check: { roles: ["general_manager", "factory_admin"] } },
  { href: factoryRoutes.adminDeadLetters, label: "Dead-Letter Queue", check: { roles: ["general_manager", "factory_admin"] } },
  { href: factoryRoutes.productionBatches, label: "Production Batches", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.recipes, label: "Recipes", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.suppliers, label: "Suppliers", permission: "suppliers.manage" },
  { href: factoryRoutes.skus, label: "SKUs", permission: "skus.manage" },
  { href: factoryRoutes.notifications, label: "Notifications", permission: "notifications.view" },
  { href: factoryRoutes.financeDocuments, label: "Finance Export Status", check: { roles: ["general_manager", "inventory_manager", "factory_admin"] } },
  { href: factoryRoutes.employeeConsumption, label: "Employee Consumption", permission: "employee_consumption.submit" },
  { href: factoryRoutes.branchRequests, label: "Branch Requests", check: { roles: ["general_manager"] } },
  { href: factoryRoutes.branchDistribution, label: "Branch Distribution", check: { roles: ["general_manager", "inventory_manager"] } },
  { href: factoryRoutes.kitchenStock, label: "Kitchen Stock", check: { roles: ["general_manager", "kitchen_manager"] } },
  { href: factoryRoutes.adminLocations, label: "Locations", check: { roles: ["general_manager", "factory_admin"] } },
];
