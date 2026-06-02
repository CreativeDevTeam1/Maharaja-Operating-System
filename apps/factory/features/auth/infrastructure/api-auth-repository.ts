import type { AuthRepository, AuthSession, AuthPermission, AuthRole, LoginCredentials, LoginResult } from "@maharaja/auth";
import { InvalidCredentialsError, permissionsForRole } from "@maharaja/auth";
import { isUnauthorized } from "@maharaja/api/errors";
import { authApi } from "../../../lib/api";

const roleMap: Record<string, AuthRole> = {
  GeneralManager: "general_manager",
  KitchenManager: "kitchen_manager",
  InventoryManager: "inventory_manager",
  FactoryAdmin: "factory_admin",
  Admin: "factory_admin",
  SuperAdmin: "super_admin",
  FactoryOperator: "factory_operator",
  FinanceReviewer: "finance_reviewer",
};

const permissionMap: Record<string, AuthPermission> = {
  "inventory.view": "factory.inventory.read",
  "inventory.post": "factory.inventory.write",
  "goods_receipts.record": "factory.inventory.write",
  "adjustments.submit": "factory.inventory.write",
  "adjustments.approve": "factory.gm.approve",
  "employee_consumption.submit": "factory.inventory.write",
  "employee_consumption.approve": "factory.gm.approve",
  "skus.manage": "factory.skus.read",
  "suppliers.manage": "factory.suppliers.read",
  "users.manage": "factory.admin",
  "attachments.manage": "factory.inventory.write",
  "notifications.view": "factory.notifications.read",
  "stock.recompute": "factory.admin",
};

function mapRole(role: string): AuthRole {
  return roleMap[role] ?? "factory_operator";
}

function uniquePermissions(permissions: AuthPermission[]) {
  return Array.from(new Set(permissions));
}

function mapPermissions(role: AuthRole, backendPermissions: string[]): AuthPermission[] {
  const mapped = backendPermissions.flatMap((permission) => {
    const direct = permissionMap[permission];
    return direct ? [direct] : [];
  });

  return uniquePermissions([...permissionsForRole(role), ...mapped]);
}

export class ApiAuthRepository implements AuthRepository {
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    try {
      const response = await authApi.login({
        username: credentials.email,
        password: credentials.password,
      });

      const role = mapRole(response.role);
      const now = new Date();
      const session: AuthSession = {
        user: {
          id: response.username,
          name: response.username,
          email: credentials.email,
          role,
          permissions: mapPermissions(role, response.permissions),
        },
        issuedAt: now.toISOString(),
        expiresAt: response.expiresAtUtc,
        tokens: {
          accessToken: response.token,
          tokenType: "Bearer",
          expiresAt: response.expiresAtUtc,
        },
      };

      return { session };
    } catch (error) {
      if (isUnauthorized(error)) {
        throw new InvalidCredentialsError();
      }

      throw error;
    }
  }

  async refresh(session: AuthSession): Promise<LoginResult> {
    return { session };
  }

  async revoke(): Promise<void> {
    return Promise.resolve();
  }
}
