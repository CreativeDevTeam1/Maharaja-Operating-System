import type { PermissionResponse } from "@maharaja/api/factory";
import { hasTranslationKey } from "./i18n";
import type { FactoryTranslator } from "./use-factory-translation";

export const FACTORY_PERMISSION_CODES = [
  "inventory.read",
  "inventory.view",
  "inventory.post",
  "goods_receipts.record",
  "adjustments.read",
  "adjustments.submit",
  "adjustments.approve",
  "employee_consumption.read",
  "employee_consumption.submit",
  "employee_consumption.approve",
  "users.read",
  "users.manage",
  "roles.manage",
  "skus.read",
  "skus.manage",
  "suppliers.manage",
  "notifications.view",
  "stock.recompute",
  "locations.manage",
  "attachments.manage",
] as const;

export type LocalizedPermission = PermissionResponse & {
  group: string;
};

const groupKeyByPrefix: Record<string, string> = {
  inventory: "permissionCatalog.group.inventory",
  goods_receipts: "permissionCatalog.group.receiving",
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
