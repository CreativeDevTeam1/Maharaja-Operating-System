import type { AuthPermission, AuthRole, AuthUser, PermissionCheck } from "../domain/types";

export const rolePermissions: Record<AuthRole, AuthPermission[]> = {
  super_admin: [
    "factory.dashboard.read",
    "factory.inventory.read",
    "factory.inventory.write",
    "factory.kitchen.read",
    "factory.kitchen.write",
    "factory.kitchen.confirm",
    "factory.gm.read",
    "factory.gm.approve",
    "factory.suppliers.read",
    "factory.skus.read",
    "factory.notifications.read",
    "factory.finance_export.read",
    "factory.finance_export.retry",
    "factory.finance.read",
    "factory.admin",
  ],
  factory_admin: [
    "factory.dashboard.read",
    "factory.inventory.read",
    "factory.inventory.write",
    "factory.kitchen.read",
    "factory.kitchen.write",
    "factory.kitchen.confirm",
    "factory.gm.read",
    "factory.gm.approve",
    "factory.suppliers.read",
    "factory.skus.read",
    "factory.notifications.read",
    "factory.finance_export.read",
    "factory.finance_export.retry",
    "factory.finance.read",
  ],
  inventory_manager: [
    "factory.dashboard.read",
    "factory.inventory.read",
    "factory.inventory.write",
    "factory.suppliers.read",
    "factory.skus.read",
    "factory.notifications.read",
    "factory.finance_export.read",
    "factory.finance_export.retry",
  ],
  kitchen_manager: [
    "factory.dashboard.read",
    "factory.kitchen.read",
    "factory.kitchen.write",
    "factory.kitchen.confirm",
    "factory.notifications.read",
  ],
  general_manager: [
    "factory.dashboard.read",
    "factory.inventory.read",
    "factory.inventory.write",
    "factory.kitchen.read",
    "factory.kitchen.write",
    "factory.kitchen.confirm",
    "factory.gm.read",
    "factory.gm.approve",
    "factory.suppliers.read",
    "factory.skus.read",
    "factory.notifications.read",
    "factory.finance_export.read",
    "factory.finance_export.retry",
  ],
  factory_operator: [
    "factory.dashboard.read",
    "factory.inventory.read",
    "factory.notifications.read",
  ],
  finance_reviewer: [
    "factory.dashboard.read",
    "factory.inventory.read",
    "factory.notifications.read",
    "factory.finance_export.read",
    "factory.finance.read",
  ],
};

export function permissionsForRole(role: AuthRole): AuthPermission[] {
  return rolePermissions[role];
}

export function hasPermission(user: AuthUser | null | undefined, permission: AuthPermission) {
  return Boolean(user?.permissions.includes(permission));
}

export function canAccess(user: AuthUser | null | undefined, check?: PermissionCheck) {
  if (!check) return true;
  if (!user) return false;

  if (check.roles?.length && !check.roles.includes(user.role)) {
    return false;
  }

  if (check.allOf?.length && !check.allOf.every((permission) => hasPermission(user, permission))) {
    return false;
  }

  if (check.anyOf?.length && !check.anyOf.some((permission) => hasPermission(user, permission))) {
    return false;
  }

  return true;
}
