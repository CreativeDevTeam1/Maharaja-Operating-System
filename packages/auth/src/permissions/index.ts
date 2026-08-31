import type { AuthPermission, AuthUser, PermissionCheck } from "../domain/types";

export function hasPermission(user: AuthUser | null | undefined, permission: AuthPermission) {
  return Boolean(user?.permissions.includes(permission));
}

export function canAccess(user: AuthUser | null | undefined, check?: PermissionCheck) {
  if (!check) return true;
  if (!user) return false;
  if (user.role === "general_manager" || user.role === "super_admin") return true;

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
