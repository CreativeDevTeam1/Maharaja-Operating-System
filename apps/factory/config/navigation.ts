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
  badgeKind?: "alerts" | "notifications";
  check?: PermissionCheck;
};

export type FactoryNavGroup = {
  label: string;
  labelKey: string;
  href: string;
  items: FactoryNavItem[];
};

export const factoryNavGroups: FactoryNavGroup[] = [
  {
    label: "Main Inventory",
    labelKey: "nav.group.mainInventory",
    href: factoryRoutes.inventory,
    items: [
      {
        label: "Dashboard",
        labelKey: "nav.dashboard",
        href: factoryRoutes.dashboard,
        icon: LayoutDashboard,
        check: { roles: ["inventory_manager"] },
      },
      {
        label: "Inventory",
        labelKey: "nav.inventory",
        href: factoryRoutes.inventory,
        icon: Boxes,
        check: { roles: ["general_manager", "inventory_manager"] },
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
      {
        label: "Inventory Alerts",
        labelKey: "nav.alerts",
        href: factoryRoutes.inventoryAlerts,
        icon: BadgeAlert,
        badgeKind: "alerts",
        check: { roles: ["general_manager", "inventory_manager"] },
      },
      {
        label: "Finance Export Status",
        labelKey: "nav.financeExport",
        href: factoryRoutes.financeDocuments,
        icon: FileText,
        check: { roles: ["general_manager", "inventory_manager", "factory_admin"] },
      },
      {
        label: "New Goods Receipt",
        labelKey: "nav.newGoodsReceipt",
        href: factoryRoutes.goodsReceipt,
        icon: PackageCheck,
        check: { allOf: ["goods_receipts.record"] },
      },
      {
        label: "Kitchen Dispatch",
        labelKey: "nav.dispatchQueue",
        href: factoryRoutes.kitchenDispatch,
        icon: Send,
        check: { allOf: ["inventory.post"] },
      },
      {
        label: "Inventory Adjustment",
        labelKey: "nav.adjustments",
        href: factoryRoutes.inventoryAdjustment,
        icon: ClipboardList,
        check: { allOf: ["adjustments.submit"] },
      },
      {
        label: "Employee Consumption",
        labelKey: "nav.employeeConsumption",
        href: factoryRoutes.employeeConsumption,
        icon: Utensils,
        check: { roles: ["general_manager", "inventory_manager"] },
      },
      { label: "Notifications", labelKey: "nav.notifications", href: factoryRoutes.notifications, icon: Bell, badgeKind: "notifications", check: { roles: ["inventory_manager"] } },
    ],
  },
  {
    label: "Kitchen Operations",
    labelKey: "nav.group.kitchenOperations",
    href: factoryRoutes.kitchen,
    items: [
      { label: "Kitchen", labelKey: "nav.kitchen", href: factoryRoutes.kitchen, icon: ChefHat, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Stock", labelKey: "nav.kitchenStock", href: factoryRoutes.kitchenStock, icon: Utensils, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Requests", labelKey: "nav.kitchenRequests", href: factoryRoutes.kitchenRequests, icon: ClipboardList, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "New Kitchen Request", labelKey: "nav.newKitchenRequest", href: factoryRoutes.kitchenNewRequest, icon: SquarePen, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Deliveries", labelKey: "nav.kitchenDeliveries", href: factoryRoutes.kitchenDeliveries, icon: PackageCheck, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Consumption", labelKey: "nav.kitchenConsumption", href: factoryRoutes.kitchenConsumption, icon: Utensils, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Alerts", labelKey: "nav.kitchenAlerts", href: factoryRoutes.kitchenAlerts, icon: BadgeAlert, badgeKind: "alerts", check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Production Batches", labelKey: "nav.productionBatches", href: factoryRoutes.productionBatches, icon: Factory, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Recipes", labelKey: "nav.recipes", href: factoryRoutes.recipes, icon: BookOpen, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Notifications", labelKey: "nav.notifications", href: factoryRoutes.notifications, icon: Bell, badgeKind: "notifications", check: { roles: ["kitchen_manager"] } },
    ],
  },
  {
    label: "Branch Requests",
    labelKey: "nav.group.branchRequests",
    href: factoryRoutes.branchRequests,
    items: [
      { label: "Branch Requests", labelKey: "nav.branchRequests", href: factoryRoutes.branchRequests, icon: Building2, check: { roles: ["general_manager"] } },
      { label: "Branch Distribution", labelKey: "nav.branchDistribution", href: factoryRoutes.branchDistribution, icon: Truck, check: { roles: ["general_manager", "inventory_manager"] } },
    ],
  },
  {
    label: "Administration",
    labelKey: "nav.group.administration",
    href: factoryRoutes.generalManager,
    items: [
      { label: "Dashboard", labelKey: "nav.dashboard", href: factoryRoutes.dashboard, icon: LayoutDashboard, check: { roles: ["general_manager", "factory_admin"] } },
      { label: "General Manager", labelKey: "nav.generalManager", href: factoryRoutes.generalManager, icon: ShieldCheck, check: { roles: ["general_manager"] } },
      { label: "Unified Approval Queue", labelKey: "nav.unifiedApprovalQueue", href: factoryRoutes.gmApprovals, icon: ClipboardCheck, check: { anyOf: ["adjustments.approve", "employee_consumption.approve"] } },
      { label: "Users Management", labelKey: "nav.adminUsers", href: factoryRoutes.adminUsers, icon: ShieldCheck, check: { allOf: ["users.read"] } },
      { label: "Admin Audit", labelKey: "nav.adminAudit", href: factoryRoutes.adminAudit, icon: ClipboardList, check: { roles: ["general_manager", "factory_admin", "inventory_manager"] } },
      { label: "HR Administration", labelKey: "nav.adminHr", href: factoryRoutes.adminHr, icon: Users, check: { roles: ["general_manager", "factory_admin"] } },
      { label: "Dead-Letter Queue", labelKey: "nav.adminDeadLetters", href: factoryRoutes.adminDeadLetters, icon: ShieldAlert, check: { roles: ["general_manager", "factory_admin"] } },
      { label: "Locations", labelKey: "nav.adminLocations", href: factoryRoutes.adminLocations, icon: MapPin, check: { roles: ["general_manager", "factory_admin"] } },
      { label: "Notifications", labelKey: "nav.notifications", href: factoryRoutes.notifications, icon: Bell, badgeKind: "notifications", check: { roles: ["general_manager", "factory_admin"] } },
    ],
  },
];

export const factoryBreadcrumbItems = factoryNavGroups.flatMap((group) => group.items);
