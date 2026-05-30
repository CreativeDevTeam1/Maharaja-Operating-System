import type { AuthPermission, PermissionCheck } from "@maharaja/auth";

export const factoryRoutes = {
  login: "/login",
  dashboard: "/dashboard",
  inventory: "/dashboard/inventory",
  suppliers: "/dashboard/suppliers",
  skus: "/dashboard/skus",
  notifications: "/dashboard/notifications",
  financeDocuments: "/dashboard/inventory/documents-finance-status",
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
  { href: factoryRoutes.suppliers, label: "Suppliers", permission: "factory.suppliers.read" },
  { href: factoryRoutes.skus, label: "SKUs", permission: "factory.skus.read" },
  { href: factoryRoutes.notifications, label: "Notifications", permission: "factory.notifications.read" },
  { href: factoryRoutes.financeDocuments, label: "Finance Export Status", permission: "factory.finance_export.read" },
];
