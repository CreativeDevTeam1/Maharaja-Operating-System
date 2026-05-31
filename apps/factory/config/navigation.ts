import type { LucideIcon } from "lucide-react";
import {
  BadgeAlert,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  ClipboardCheck,
  FileText,
  Gauge,
  ChefHat,
  LayoutDashboard,
  Package,
  PackageCheck,
  ShieldCheck,
  Send,
  SquarePen,
  Truck,
} from "lucide-react";
import type { PermissionCheck } from "@maharaja/auth";
import { factoryRoutes } from "./routes";

export type FactoryNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  check?: PermissionCheck;
};

export type FactoryNavGroup = {
  label: string;
  items: FactoryNavItem[];
};

export const factoryNavGroups: FactoryNavGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Dashboard",
        href: factoryRoutes.dashboard,
        icon: LayoutDashboard,
        check: { allOf: ["factory.dashboard.read"] },
      },
      {
        label: "Inventory",
        href: factoryRoutes.inventory,
        icon: Boxes,
        check: { allOf: ["factory.inventory.read"] },
      },
      {
        label: "Kitchen",
        href: factoryRoutes.kitchen,
        icon: ChefHat,
        check: { allOf: ["factory.kitchen.read"] },
      },
      {
        label: "General Manager",
        href: factoryRoutes.generalManager,
        icon: ShieldCheck,
        check: { allOf: ["factory.gm.read"] },
      },
      {
        label: "Suppliers",
        href: factoryRoutes.suppliers,
        icon: Building2,
        check: { allOf: ["factory.suppliers.read"] },
      },
      {
        label: "SKUs",
        href: factoryRoutes.skus,
        icon: Package,
        check: { allOf: ["factory.skus.read"] },
      },
    ],
  },
  {
    label: "Control",
    items: [
      {
        label: "Alerts",
        href: "/dashboard/inventory/alerts-monitoring",
        icon: BadgeAlert,
        badge: 7,
        check: { anyOf: ["factory.inventory.read", "factory.kitchen.read", "factory.gm.read"] },
      },
      {
        label: "GM Approvals",
        href: factoryRoutes.gmApprovals,
        icon: ClipboardCheck,
        badge: 9,
        check: { allOf: ["factory.gm.approve"] },
      },
      {
        label: "Finance Export Status",
        href: factoryRoutes.financeDocuments,
        icon: FileText,
        check: { allOf: ["factory.finance_export.read"] },
      },
      {
        label: "Notifications",
        href: factoryRoutes.notifications,
        icon: Bell,
        badge: 3,
        check: { allOf: ["factory.notifications.read"] },
      },
    ],
  },
];

export const factoryQuickActions: FactoryNavItem[] = [
  {
    label: "New Goods Receipt",
    href: "/dashboard/inventory/new-goods-receipt",
    icon: PackageCheck,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "Dispatch Queue",
    href: "/dashboard/inventory/kitchen-dispatch-queue",
    icon: Send,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "Branch Distribution",
    href: "/dashboard/inventory/branch-direct-distribution-queue",
    icon: Truck,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "Adjustments",
    href: "/dashboard/inventory/inventory-adjustment",
    icon: ClipboardList,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "New Kitchen Request",
    href: factoryRoutes.kitchenNewRequest,
    icon: SquarePen,
    check: { allOf: ["factory.kitchen.write"] },
  },
  {
    label: "GM Approval Queue",
    href: factoryRoutes.gmApprovals,
    icon: Gauge,
    check: { allOf: ["factory.gm.approve"] },
  },
];

export const factoryBreadcrumbItems = [...factoryNavGroups.flatMap((group) => group.items), ...factoryQuickActions];
