import type { AuthRepository, AuthSession, AuthRole, LoginCredentials, LoginResult } from "@maharaja/auth";
import { InvalidCredentialsError } from "@maharaja/auth";
import { isUnauthorized } from "@maharaja/api/errors";
import { authApi, currentUserApi } from "../../../lib/api";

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

function mapRole(role: string): AuthRole {
  return roleMap[role] ?? "factory_operator";
}

function uniquePermissions(permissions: string[]) {
  return Array.from(new Set(permissions));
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
          permissions: uniquePermissions(response.permissions),
          kitchenLocationId: response.kitchenLocationId ?? null,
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
    const currentUser = await currentUserApi.me();
    return {
      session: {
        ...session,
        user: {
          ...session.user,
          id: currentUser.id,
          name: currentUser.username,
          role: mapRole(currentUser.role),
          permissions: uniquePermissions(currentUser.permissions),
          kitchenLocationId: currentUser.kitchenLocationId ?? null,
        },
      },
    };
  }

  async revoke(): Promise<void> {
    return Promise.resolve();
  }
}
