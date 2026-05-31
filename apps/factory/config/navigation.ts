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
  /** English fallback label (also used as breadcrumb base and React key). */
  label: string;
  /** Localization catalogue key resolved by the shell via `t(labelKey)`. */
  labelKey: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  check?: PermissionCheck;
};

export type FactoryNavGroup = {
  label: string;
  labelKey: string;
  items: FactoryNavItem[];
};

export const factoryNavGroups: FactoryNavGroup[] = [
  {
    label: "Workspace",
    labelKey: "nav.group.workspace",
    items: [
      {
        label: "Dashboard",
        labelKey: "nav.dashboard",
        href: factoryRoutes.dashboard,
        icon: LayoutDashboard,
        check: { allOf: ["factory.dashboard.read"] },
      },
      {
        label: "Inventory",
        labelKey: "nav.inventory",
        href: factoryRoutes.inventory,
        icon: Boxes,
        check: { allOf: ["factory.inventory.read"] },
      },
      {
        label: "Kitchen",
        labelKey: "nav.kitchen",
        href: factoryRoutes.kitchen,
        icon: ChefHat,
        check: { allOf: ["factory.kitchen.read"] },
      },
      {
        label: "General Manager",
        labelKey: "nav.generalManager",
        href: factoryRoutes.generalManager,
        icon: ShieldCheck,
        check: { allOf: ["factory.gm.read"] },
      },
      {
        label: "Suppliers",
        labelKey: "nav.suppliers",
        href: factoryRoutes.suppliers,
        icon: Building2,
        check: { allOf: ["factory.suppliers.read"] },
      },
      {
        label: "SKUs",
        labelKey: "nav.skus",
        href: factoryRoutes.skus,
        icon: Package,
        check: { allOf: ["factory.skus.read"] },
      },
    ],
  },
  {
    label: "Control",
    labelKey: "nav.group.control",
    items: [
      {
        label: "Alerts",
        labelKey: "nav.alerts",
        href: "/dashboard/inventory/alerts-monitoring",
        icon: BadgeAlert,
        badge: 7,
        check: { anyOf: ["factory.inventory.read", "factory.kitchen.read", "factory.gm.read"] },
      },
      {
        label: "GM Approvals",
        labelKey: "nav.gmApprovals",
        href: factoryRoutes.gmApprovals,
        icon: ClipboardCheck,
        badge: 9,
        check: { allOf: ["factory.gm.approve"] },
      },
      {
        label: "Finance Export Status",
        labelKey: "nav.financeExport",
        href: factoryRoutes.financeDocuments,
        icon: FileText,
        check: { allOf: ["factory.finance_export.read"] },
      },
      {
        label: "Notifications",
        labelKey: "nav.notifications",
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
    labelKey: "nav.newGoodsReceipt",
    href: "/dashboard/inventory/new-goods-receipt",
    icon: PackageCheck,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "Dispatch Queue",
    labelKey: "nav.dispatchQueue",
    href: "/dashboard/inventory/kitchen-dispatch-queue",
    icon: Send,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "Branch Distribution",
    labelKey: "nav.branchDistribution",
    href: "/dashboard/inventory/branch-direct-distribution-queue",
    icon: Truck,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "Adjustments",
    labelKey: "nav.adjustments",
    href: "/dashboard/inventory/inventory-adjustment",
    icon: ClipboardList,
    check: { allOf: ["factory.inventory.write"] },
  },
  {
    label: "New Kitchen Request",
    labelKey: "nav.newKitchenRequest",
    href: factoryRoutes.kitchenNewRequest,
    icon: SquarePen,
    check: { allOf: ["factory.kitchen.write"] },
  },
  {
    label: "GM Approval Queue",
    labelKey: "nav.gmApprovalQueue",
    href: factoryRoutes.gmApprovals,
    icon: Gauge,
    check: { allOf: ["factory.gm.approve"] },
  },
];

export const factoryBreadcrumbItems = [...factoryNavGroups.flatMap((group) => group.items), ...factoryQuickActions];
