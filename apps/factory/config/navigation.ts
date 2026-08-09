import type { LucideIcon } from "lucide-react";
import {
  BadgeAlert,
  BarChart3,
  Bell,
  Boxes,
  BookOpen,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Factory,
  FileText,
  GitMerge,
  ChefHat,
  LayoutDashboard,
  MapPin,
  Package,
  PackageCheck,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  Send,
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
  /** Restricts landing routes that must not match deeper sibling modules. */
  exact?: boolean;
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
    label: "Administration",
    labelKey: "nav.group.administration",
    href: factoryRoutes.dashboard,
    items: [
      { label: "Dashboard", labelKey: "nav.dashboard", href: factoryRoutes.dashboard, exact: true, icon: LayoutDashboard, check: { allOf: ["admin.dashboard.view"] } },
      { label: "GM Approval Queue", labelKey: "nav.gmApprovalQueue", href: factoryRoutes.gmApprovals, icon: ClipboardCheck, check: { allOf: ["approvals.view"] } },
      { label: "Executive Metrics", labelKey: "nav.executiveMetrics", href: factoryRoutes.gmAnalytics, icon: BarChart3, check: { allOf: ["admin.dashboard.view"] } },
      { label: "Role Management", labelKey: "nav.adminRoles", href: factoryRoutes.adminRoles, icon: ShieldCheck, check: { allOf: ["users.read"] } },
      { label: "Admin Audit", labelKey: "nav.adminAudit", href: factoryRoutes.adminAudit, icon: ClipboardList, check: { allOf: ["audit.view"] } },
      { label: "HR Administration", labelKey: "nav.adminHr", href: factoryRoutes.adminHr, icon: Users, check: { allOf: ["hr.manage"] } },
      { label: "Dead-Letter Queue", labelKey: "nav.adminDeadLetters", href: factoryRoutes.adminDeadLetters, icon: ShieldAlert, check: { allOf: ["dead_letters.manage"] } },
      { label: "Locations", labelKey: "nav.adminLocations", href: factoryRoutes.adminLocations, icon: MapPin, check: { allOf: ["locations.manage"] } },
      { label: "Notifications", labelKey: "nav.notifications", href: factoryRoutes.notifications, icon: Bell, badgeKind: "notifications", check: { allOf: ["notifications.view"] } },
    ],
  },
  {
    label: "Main Inventory",
    labelKey: "nav.group.mainInventory",
    href: factoryRoutes.inventory,
    items: [
      {
        label: "Dashboard",
        labelKey: "nav.dashboard",
        href: factoryRoutes.dashboard,
        exact: true,
        icon: LayoutDashboard,
        check: { allOf: ["inventory.view"] },
      },
      {
        label: "Inventory",
        labelKey: "nav.inventory",
        href: factoryRoutes.inventory,
        icon: Boxes,
        check: { allOf: ["inventory.view"] },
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
        check: { allOf: ["inventory.view"] },
      },
      {
        label: "Finance Export Status",
        labelKey: "nav.financeExport",
        href: factoryRoutes.financeDocuments,
        icon: FileText,
        check: { allOf: ["documents.view"] },
      },
      {
        label: "New Goods Receipt",
        labelKey: "nav.newGoodsReceipt",
        href: factoryRoutes.goodsReceipt,
        icon: PackageCheck,
        check: { allOf: ["goods_receipts.record"] },
      },
      {
        label: "Saved Goods Receipts",
        labelKey: "nav.savedGoodsReceipts",
        href: factoryRoutes.savedGoodsReceipts,
        icon: BookOpen,
        check: { allOf: ["goods_receipts.record"] },
      },
      {
        label: "Kitchen Dispatch",
        labelKey: "nav.dispatchQueue",
        href: factoryRoutes.kitchenDispatch,
        icon: Send,
        check: { allOf: ["kitchen_requests.dispatch"] },
      },
      {
        label: "Branch Distribution",
        labelKey: "nav.branchDistribution",
        href: factoryRoutes.branchDistribution,
        icon: Truck,
        check: { allOf: ["branch_requests.read"] },
      },
      {
        label: "Branch Discrepancy Report",
        labelKey: "nav.branchDiscrepancyReport",
        href: factoryRoutes.branchDiscrepancyReport,
        icon: GitMerge,
        check: { allOf: ["branch_requests.discrepancies.manage"] },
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
        check: { allOf: ["employee_consumption.read"] },
      },
      {
        label: "Employee Consumption History",
        labelKey: "nav.employeeConsumptionHistory",
        href: factoryRoutes.employeeConsumptionHistory,
        icon: ClipboardList,
        check: { allOf: ["employee_consumption.read"] },
      },
      { label: "Notifications", labelKey: "nav.notifications", href: factoryRoutes.notifications, icon: Bell, badgeKind: "notifications", check: { allOf: ["notifications.view"] } },
    ],
  },
  {
    label: "Kitchen Operations",
    labelKey: "nav.group.kitchenOperations",
    href: factoryRoutes.kitchen,
    items: [
      { label: "Kitchen", labelKey: "nav.kitchen", href: factoryRoutes.kitchen, icon: ChefHat, check: { allOf: ["kitchen_requests.read"] } },
      { label: "Kitchen Stock", labelKey: "nav.kitchenStock", href: factoryRoutes.kitchenStock, icon: Utensils, check: { allOf: ["inventory.view"] } },
      { label: "Prep Batches", labelKey: "nav.kitchenPrep", href: factoryRoutes.kitchenPrep, icon: Scissors, check: { allOf: ["inventory.view", "kitchen_stock.prep_loss.record"] } },
      { label: "Kitchen Requests", labelKey: "nav.kitchenRequests", href: factoryRoutes.kitchenRequests, icon: ClipboardList, check: { allOf: ["kitchen_requests.read"] } },
      { label: "Kitchen Deliveries", labelKey: "nav.kitchenDeliveries", href: factoryRoutes.kitchenDeliveries, icon: PackageCheck, check: { allOf: ["kitchen_requests.read"] } },
      { label: "Kitchen Discrepancy Report", labelKey: "nav.kitchenDiscrepancyReport", href: factoryRoutes.kitchenDiscrepancyReport, icon: GitMerge, check: { allOf: ["kitchen_requests.discrepancies.manage"] } },
      { label: "Kitchen Consumption", labelKey: "nav.kitchenConsumption", href: factoryRoutes.kitchenConsumption, icon: Utensils, check: { allOf: ["production_batches.exceptions.view"] } },
      { label: "Kitchen Alerts", labelKey: "nav.kitchenAlerts", href: factoryRoutes.kitchenAlerts, icon: BadgeAlert, badgeKind: "alerts", check: { allOf: ["kitchen_requests.read"] } },
      { label: "Kitchen", labelKey: "nav.kitchen", href: factoryRoutes.kitchen, icon: ChefHat, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Stock", labelKey: "nav.kitchenStock", href: factoryRoutes.kitchenStock, icon: Utensils, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Record Prep Loss", labelKey: "nav.kitchenPrep", href: factoryRoutes.kitchenPrep, icon: Scissors, check: { roles: ["general_manager", "kitchen_manager"] } },
      // The Inventory Manager decides these alongside the GM, so they need a way to reach
      // the queue — approving and then dispatching are two halves of the same job.
      { label: "Kitchen Requests", labelKey: "nav.kitchenRequests", href: factoryRoutes.kitchenRequests, icon: ClipboardList, check: { roles: ["general_manager", "kitchen_manager", "inventory_manager"] } },
      { label: "Kitchen Deliveries", labelKey: "nav.kitchenDeliveries", href: factoryRoutes.kitchenDeliveries, icon: PackageCheck, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Discrepancy Report", labelKey: "nav.kitchenDiscrepancyReport", href: factoryRoutes.kitchenDiscrepancyReport, icon: GitMerge, check: { roles: ["general_manager"] } },
      { label: "Kitchen Consumption", labelKey: "nav.kitchenConsumption", href: factoryRoutes.kitchenConsumption, icon: Utensils, check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Kitchen Alerts", labelKey: "nav.kitchenAlerts", href: factoryRoutes.kitchenAlerts, icon: BadgeAlert, badgeKind: "alerts", check: { roles: ["general_manager", "kitchen_manager"] } },
      { label: "Production Batches", labelKey: "nav.productionBatches", href: factoryRoutes.productionBatches, icon: Factory, check: { allOf: ["production_batches.manage"] } },
      { label: "Yield & Discrepancies", labelKey: "nav.productionExceptions", href: factoryRoutes.productionExceptions, icon: ShieldAlert, check: { allOf: ["production_batches.exceptions.view"] } },
      { label: "Recipes", labelKey: "nav.recipes", href: factoryRoutes.recipes, icon: BookOpen, check: { allOf: ["recipes.read"] } },
      { label: "Notifications", labelKey: "nav.notifications", href: factoryRoutes.notifications, icon: Bell, badgeKind: "notifications", check: { allOf: ["notifications.view"] } },
    ],
  },
];

export const factoryBreadcrumbItems = factoryNavGroups.flatMap((group) => group.items);
