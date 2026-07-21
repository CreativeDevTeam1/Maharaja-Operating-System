import {
  AuthService,
  BrowserSessionStorage,
  InvalidCredentialsError,
  permissionsForRole,
  type AuthRepository,
  type AuthRole,
} from "@maharaja/auth";
import { FACTORY_API_BASE } from "../../../lib/api";

type BackendLoginResponse = {
  token: string;
  id: string;
  username: string;
  role: string;
  expiresAtUtc: string;
};

const roles: Record<string, AuthRole> = {
  GeneralManager: "general_manager",
  InventoryManager: "inventory_manager",
  KitchenManager: "kitchen_manager",
};

export const factoryAuthRepository: AuthRepository = {
  async login(credentials) {
    const response = await fetch(`${FACTORY_API_BASE}/api/factory/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: credentials.email, password: credentials.password }),
    });

    if (response.status === 401) throw new InvalidCredentialsError();
    if (!response.ok) {
      const error = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new Error(error?.message ?? `Login failed (${response.status}).`);
    }

    const result = (await response.json()) as BackendLoginResponse;
    const role = roles[result.role];
    if (!role) throw new Error(`Unsupported backend role: ${result.role}`);

    const issuedAt = new Date().toISOString();
    return {
      session: {
        user: {
          id: result.id,
          name: result.username,
          email: credentials.email,
          role,
          permissions: permissionsForRole(role),
        },
        issuedAt,
        expiresAt: result.expiresAtUtc,
        tokens: {
          accessToken: result.token,
          tokenType: "Bearer",
          expiresAt: result.expiresAtUtc,
        },
      },
    };
  },
  // ponytail: The backend has no refresh/revoke endpoints; expiry is enforced locally until it does.
  refresh: (session) => Promise.resolve({ session }),
  revoke: () => Promise.resolve(),
};

const sessionStorage = new BrowserSessionStorage();
if (sessionStorage.read()?.tokens.accessToken.startsWith("mock_")) sessionStorage.clear();

export const factoryAuthService = new AuthService(factoryAuthRepository, sessionStorage);
