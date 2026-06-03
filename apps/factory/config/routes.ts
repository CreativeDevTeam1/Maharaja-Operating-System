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
  branchRequests: "/dashboard/inventory/branch-requests",
} as const;

export type FactoryRoute = (typeof factoryRoutes)[keyof typeof factoryRoutes];

export type FactoryRoutePolicy = {
  href: FactoryRoute | string;
  label: string;
  permission?: AuthPermission;
  check?: PermissionCheck;
};

export const protectedRoutes: FactoryRoutePolicy[] = [
  { href: factoryRoutes.dashboard, label: "Dashboard", permission: "factory.dashboard.read" },
  { href: factoryRoutes.inventory, label: "Inventory", permission: "factory.inventory.read" },
  { href: factoryRoutes.kitchen, label: "Kitchen", permission: "factory.kitchen.read" },
  { href: factoryRoutes.kitchenRequests, label: "Kitchen Requests", permission: "factory.kitchen.read" },
  { href: factoryRoutes.kitchenNewRequest, label: "New Kitchen Request", permission: "factory.kitchen.write" },
  { href: factoryRoutes.kitchenDeliveries, label: "Kitchen Deliveries", permission: "factory.kitchen.confirm" },
  { href: factoryRoutes.kitchenConsumption, label: "Kitchen Consumption", permission: "factory.kitchen.read" },
  { href: factoryRoutes.kitchenAlerts, label: "Kitchen Alerts", permission: "factory.kitchen.read" },
  { href: factoryRoutes.generalManager, label: "General Manager", permission: "factory.gm.read" },
  { href: factoryRoutes.gmApprovals, label: "GM Approvals", permission: "factory.gm.approve" },
  { href: factoryRoutes.gmOperations, label: "GM Operations", permission: "factory.gm.read" },
  { href: factoryRoutes.gmAnalytics, label: "GM Analytics", permission: "factory.gm.read" },
  { href: factoryRoutes.gmGovernance, label: "GM Governance", permission: "factory.gm.read" },
  { href: factoryRoutes.adminUsers, label: "Users Management", permission: "factory.gm.read" },
  { href: factoryRoutes.adminAudit, label: "Admin Audit", permission: "factory.gm.read" },
  { href: factoryRoutes.adminHr, label: "HR Administration", permission: "factory.gm.read" },
  { href: factoryRoutes.adminDeadLetters, label: "Dead-Letter Queue", permission: "factory.gm.read" },
  { href: factoryRoutes.productionBatches, label: "Production Batches", permission: "factory.kitchen.read" },
  { href: factoryRoutes.recipes, label: "Recipes", permission: "factory.kitchen.read" },
  { href: factoryRoutes.suppliers, label: "Suppliers", permission: "factory.suppliers.read" },
  { href: factoryRoutes.skus, label: "SKUs", permission: "factory.skus.read" },
  { href: factoryRoutes.notifications, label: "Notifications", permission: "factory.notifications.read" },
  { href: factoryRoutes.financeDocuments, label: "Finance Export Status", permission: "factory.finance_export.read" },
  { href: factoryRoutes.branchRequests, label: "Branch Requests", permission: "factory.gm.read" },
];
