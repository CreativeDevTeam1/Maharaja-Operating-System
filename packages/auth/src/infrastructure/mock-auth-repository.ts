import type { AuthRepository, LoginResult } from "../domain/contracts";
import { InvalidCredentialsError } from "../domain/errors";
import type { AuthSession, AuthUser, LoginCredentials } from "../domain/types";

type MockUserRecord = AuthUser & {
  password: string;
};

const gmPermissions = [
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
  "skus.manage",
  "suppliers.manage",
  "notifications.view",
  "stock.recompute",
  "locations.manage",
];

const mockUsers: MockUserRecord[] = [
  {
    id: "usr_factory_admin",
    name: "Khalifa Hassan",
    email: "admin@maharaja.com",
    password: "Maharaja@2026",
    role: "factory_admin",
    permissions: gmPermissions,
  },
  {
    id: "usr_inventory_manager",
    name: "Inventory Manager",
    email: "inventory@maharaja.com",
    password: "Maharaja@2026",
    role: "inventory_manager",
    permissions: [
      "inventory.view",
      "inventory.post",
      "goods_receipts.record",
      "adjustments.read",
      "adjustments.submit",
      "employee_consumption.read",
      "employee_consumption.submit",
      "skus.manage",
      "suppliers.manage",
      "notifications.view",
    ],
  },
  {
    id: "usr_kitchen_manager",
    name: "Kitchen Manager",
    email: "kitchen@maharaja.com",
    password: "Maharaja@2026",
    role: "kitchen_manager",
    permissions: ["notifications.view"],
  },
  {
    id: "usr_general_manager",
    name: "General Manager",
    email: "gm@maharaja.com",
    password: "Maharaja@2026",
    role: "general_manager",
    permissions: gmPermissions,
  },
];

function createToken(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function createSession(user: AuthUser): AuthSession {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 1000 * 60 * 60 * 12);

  return {
    user,
    issuedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    tokens: {
      accessToken: createToken("mock_access"),
      refreshToken: createToken("mock_refresh"),
      tokenType: "Bearer",
      expiresAt: expiresAt.toISOString(),
    },
  };
}

export class MockAuthRepository implements AuthRepository {
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    await new Promise((resolve) => setTimeout(resolve, 350));

    const user = mockUsers.find(
      (record) =>
        record.email.toLowerCase() === credentials.email.toLowerCase() &&
        record.password === credentials.password,
    );

    if (!user) {
      throw new InvalidCredentialsError();
    }

    const { password: _password, ...safeUser } = user;
    return { session: createSession(safeUser) };
  }

  async refresh(session: AuthSession): Promise<LoginResult> {
    return { session: createSession(session.user) };
  }

  async revoke(): Promise<void> {
    return Promise.resolve();
  }
}
