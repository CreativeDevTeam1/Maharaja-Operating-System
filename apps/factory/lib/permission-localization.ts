import type { PermissionResponse } from "@maharaja/api/factory";
import { hasTranslationKey } from "./i18n";
import type { FactoryTranslator } from "./use-factory-translation";

export const FACTORY_PERMISSION_CODES = [
  "inventory.read",
  "inventory.view",
  "inventory.post",
  "goods_receipts.read",
  "goods_receipts.record",
  "safe.view",
  "safe.manage",
  "factory_expenses.read",
  "factory_expenses.manage",
  "adjustments.read",
  "adjustments.submit",
  "adjustments.approve",
  "employee_consumption.read",
  "employee_consumption.manage",
  "users.read",
  "users.manage",
  "roles.manage",
  "skus.read",
  "skus.manage",
  "skus.deviation_standards",
  "suppliers.manage",
  "notifications.view",
  "stock.recompute",
  "locations.manage",
  "attachments.manage",
  "admin.dashboard.view",
  "approvals.view",
  "audit.view",
  "documents.view",
  "hr.manage",
  "dead_letters.manage",
  "reports.export",
  "kitchen_requests.read",
  "kitchen_requests.submit",
  "kitchen_requests.approve",
  "kitchen_requests.dispatch",
  "kitchen_requests.receive",
  "kitchen_requests.discrepancies.report",
  "kitchen_requests.discrepancies.manage",
  "kitchen_transfers.create",
  "kitchen_stock.prep_loss.record",
  "branch_requests.read",
  "branch_requests.submit",
  "branch_requests.approve",
  "branch_requests.dispatch",
  "branch_requests.receive",
  "branch_requests.discrepancies.manage",
  "branch_requests.costs.view",
  "recipes.read",
  "recipes.manage",
  "recipes.set_primary",
  "consumption.approve",
  "consumption.submit",
  "production_batches.manage",
  "production_batches.exceptions.view",
  "production_batches.deviations.review",
  "production_batches.deviations.acknowledge",
] as const;

export type LocalizedPermission = PermissionResponse & {
  group: string;
};

const groupKeyByPrefix: Record<string, string> = {
  inventory: "permissionCatalog.group.inventory",
  goods_receipts: "permissionCatalog.group.receiving",
  safe: "permissionCatalog.group.receiving",
  factory_expenses: "permissionCatalog.group.receiving",
  adjustments: "permissionCatalog.group.adjustments",
  employee_consumption: "permissionCatalog.group.employeeConsumption",
  users: "permissionCatalog.group.administration",
  roles: "permissionCatalog.group.administration",
  skus: "permissionCatalog.group.masterData",
  suppliers: "permissionCatalog.group.masterData",
  notifications: "permissionCatalog.group.notifications",
  stock: "permissionCatalog.group.stock",
  locations: "permissionCatalog.group.locations",
  attachments: "permissionCatalog.group.attachments",
  admin: "permissionCatalog.group.administration",
  approvals: "permissionCatalog.group.approvals",
  audit: "permissionCatalog.group.audit",
  documents: "permissionCatalog.group.documents",
  hr: "permissionCatalog.group.hr",
  dead_letters: "permissionCatalog.group.integrations",
  reports: "permissionCatalog.group.reports",
  kitchen_requests: "permissionCatalog.group.kitchenRequests",
  kitchen_transfers: "permissionCatalog.group.kitchenTransfers",
  kitchen_stock: "permissionCatalog.group.kitchenStock",
  branch_requests: "permissionCatalog.group.branchRequests",
  recipes: "permissionCatalog.group.recipes",
  consumption: "permissionCatalog.group.employeeConsumption",
  production_batches: "permissionCatalog.group.productionGovernance",
};

export function permissionTranslationKey(code: string, field: "name" | "description") {
  return `permissionCatalog.${code}.${field}`;
}

/**
 * Resolve backend permission metadata through the Factory locale catalogue.
 * Backend names/descriptions are intentionally never used as display fallbacks:
 * an unknown future code receives localized generic copy instead of leaking an
 * English API label into an Arabic interface.
 */
export function localizePermission(permission: PermissionResponse, t: FactoryTranslator): LocalizedPermission {
  const nameKey = permissionTranslationKey(permission.code, "name");
  const descriptionKey = permissionTranslationKey(permission.code, "description");
  const prefix = permission.code.split(".")[0] ?? "";

  return {
    ...permission,
    name: hasTranslationKey(nameKey) ? t(nameKey) : t("permissionCatalog.unknown.name"),
    description: hasTranslationKey(descriptionKey)
      ? t(descriptionKey)
      : t("permissionCatalog.unknown.description"),
    group: t(groupKeyByPrefix[prefix] ?? "permissionCatalog.group.other"),
  };
}
