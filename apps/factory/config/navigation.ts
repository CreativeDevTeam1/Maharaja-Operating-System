import type { LucideIcon } from "lucide-react";
import {
  BadgeAlert,
  Bell,
  Boxes,
  BookOpen,
  Building2,
  ClipboardList,
  ClipboardCheck,
  Factory,
  FileText,
  Gauge,
  ChefHat,
  LayoutDashboard,
  MapPin,
  Package,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Send,
  SquarePen,
  Truck,
  Utensils,
  Users,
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
        check: { roles: ["general_manager", "inventory_manager", "kitchen_manager"] },
      },
      {
        label: "Inventory",
        labelKey: "nav.inventory",
        href: factoryRoutes.inventory,
        icon: Boxes,
        check: { roles: ["general_manager", "inventory_manager"] },
      },
      {
        label: "Kitchen",
        labelKey: "nav.kitchen",
        href: factoryRoutes.kitchen,
        icon: ChefHat,
        check: { roles: ["general_manager", "kitchen_manager"] },
      },
      {
        label: "Kitchen Stock",
        labelKey: "nav.kitchenStock",
        href: factoryRoutes.kitchenStock,
        icon: Utensils,
        check: { roles: ["general_manager", "kitchen_manager"] },
      },
      {
        label: "General Manager",
        labelKey: "nav.generalManager",
        href: factoryRoutes.generalManager,
        icon: ShieldCheck,
        check: { roles: ["general_manager"] },
      },
      {
        label: "Production Batches",
        labelKey: "nav.productionBatches",
        href: factoryRoutes.productionBatches,
        icon: Factory,
        check: { roles: ["general_manager", "kitchen_manager"] },
      },
      {
        label: "Recipes",
        labelKey: "nav.recipes",
        href: factoryRoutes.recipes,
        icon: BookOpen,
        check: { roles: ["general_manager", "kitchen_manager"] },
      },
      {
        label: "Suppliers",
        labelKey: "nav.suppliers",
        href: factoryRoutes.suppliers,
        icon: Building2,
        check: { allOf: ["suppliers.manage"] },
      },
      {
        label: "SKUs",
        labelKey: "nav.skus",
        href: factoryRoutes.skus,
        icon: Package,
        check: { allOf: ["skus.manage"] },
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
        check: { roles: ["general_manager", "inventory_manager", "kitchen_manager"] },
      },
      {
        label: "Dispatch Queue",
        labelKey: "nav.dispatchQueue",
        href: "/dashboard/inventory/kitchen-dispatch-queue",
        icon: Send,
        check: { roles: ["general_manager", "inventory_manager"] },
      },
      {
        label: "GM Approvals",
        labelKey: "nav.gmApprovals",
        href: factoryRoutes.gmApprovals,
        icon: ClipboardCheck,
        badge: 9,
        check: { roles: ["general_manager"] },
      },
      {
        label: "Users Management",
        labelKey: "nav.adminUsers",
        href: factoryRoutes.adminUsers,
        icon: ShieldCheck,
        check: { allOf: ["users.read"] },
      },
      {
        label: "Admin Audit",
        labelKey: "nav.adminAudit",
        href: factoryRoutes.adminAudit,
        icon: ClipboardList,
        check: { roles: ["general_manager", "factory_admin"] },
      },
      {
        label: "HR Administration",
        labelKey: "nav.adminHr",
        href: factoryRoutes.adminHr,
        icon: Users,
        check: { roles: ["general_manager", "factory_admin"] },
      },
      {
        label: "Dead-Letter Queue",
        labelKey: "nav.adminDeadLetters",
        href: factoryRoutes.adminDeadLetters,
        icon: ShieldAlert,
        check: { roles: ["general_manager", "factory_admin"] },
      },
      {
        label: "Finance Export Status",
        labelKey: "nav.financeExport",
        href: factoryRoutes.financeDocuments,
        icon: FileText,
        check: { roles: ["general_manager", "inventory_manager", "factory_admin"] },
      },
      {
        label: "Locations",
        labelKey: "nav.adminLocations",
        href: factoryRoutes.adminLocations,
        icon: MapPin,
        check: { roles: ["general_manager", "factory_admin"] },
      },
      {
        label: "Notifications",
        labelKey: "nav.notifications",
        href: factoryRoutes.notifications,
        icon: Bell,
        badge: 3,
        check: { allOf: ["notifications.view"] },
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
    check: { allOf: ["goods_receipts.record"] },
  },
  {
    label: "Dispatch Queue",
    labelKey: "nav.dispatchQueue",
    href: "/dashboard/inventory/kitchen-dispatch-queue",
    icon: Send,
    check: { roles: ["general_manager", "inventory_manager"] },
  },
  {
    label: "Branch Distribution",
    labelKey: "nav.branchDistribution",
    href: "/dashboard/inventory/branch-direct-distribution-queue",
    icon: Truck,
    check: { roles: ["general_manager"] },
  },
  {
    label: "Branch Requests",
    labelKey: "nav.branchRequests",
    href: factoryRoutes.branchRequests,
    icon: Building2,
    check: { roles: ["general_manager"] },
  },
  {
    label: "Adjustments",
    labelKey: "nav.adjustments",
    href: "/dashboard/inventory/inventory-adjustment",
    icon: ClipboardList,
    check: { allOf: ["adjustments.submit"] },
  },
  {
    label: "New Kitchen Request",
    labelKey: "nav.newKitchenRequest",
    href: factoryRoutes.kitchenNewRequest,
    icon: SquarePen,
    check: { roles: ["general_manager", "kitchen_manager"] },
  },
  {
    label: "GM Approval Queue",
    labelKey: "nav.gmApprovalQueue",
    href: factoryRoutes.gmApprovals,
    icon: Gauge,
    check: { roles: ["general_manager"] },
  },
];

export const factoryBreadcrumbItems = [...factoryNavGroups.flatMap((group) => group.items), ...factoryQuickActions];
