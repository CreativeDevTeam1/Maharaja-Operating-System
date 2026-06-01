export type AuthRole =
  | "super_admin"
  | "factory_admin"
  | "inventory_manager"
  | "kitchen_manager"
  | "general_manager"
  | "factory_operator"
  | "finance_reviewer";

export type AuthPermission =
  | "factory.dashboard.read"
  | "factory.inventory.read"
  | "factory.inventory.write"
  | "factory.kitchen.read"
  | "factory.kitchen.write"
  | "factory.kitchen.confirm"
  | "factory.gm.read"
  | "factory.gm.approve"
  | "factory.suppliers.read"
  | "factory.skus.read"
  | "factory.notifications.read"
  | "factory.finance_export.read"
  | "factory.finance_export.retry"
  | "factory.finance.read"
  | "factory.admin";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  permissions: AuthPermission[];
  avatarUrl?: string;
};

export type AuthTokenSet = {
  accessToken: string;
  refreshToken?: string;
  tokenType: "Bearer";
  expiresAt: string;
};

export type AuthSession = {
  user: AuthUser;
  tokens: AuthTokenSet;
  issuedAt: string;
  expiresAt: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export type PermissionCheck = {
  allOf?: AuthPermission[];
  anyOf?: AuthPermission[];
  roles?: AuthRole[];
};
