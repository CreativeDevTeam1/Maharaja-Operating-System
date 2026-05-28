import type { AuthUser, PermissionCheck } from "../domain/types";
import { canAccess } from "../permissions";

export function requirePermission(user: AuthUser | null | undefined, check?: PermissionCheck) {
  return canAccess(user, check);
}
