export type AuthRole =
  | "super_admin"
  | "factory_admin"
  | "inventory_manager"
  | "kitchen_manager"
  | "general_manager"
  | "factory_operator"
  | "finance_reviewer";

export type AuthPermission = string;

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  permissions: AuthPermission[];
  avatarUrl?: string;
  /** Kitchen Manager's assigned kitchen location id; null/undefined for unscoped roles (e.g. GM). */
  kitchenLocationId?: string | null;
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
