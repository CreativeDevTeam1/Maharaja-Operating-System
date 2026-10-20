import { ApiClient } from "@maharaja/api/client";
import type { ApiError } from "@maharaja/api/errors";
import { BrowserSessionStorage } from "@maharaja/auth";
import { translateKey } from "./i18n";

/**
 * Contract with the local branch server (POS-0.2, POS-0.3, POS-1.1 to POS-1.7).
 *
 * ponytail: drafted ahead of POS-E0-BE and POS-E1-BE. Until the backend ships, requests go to
 * the in-memory stand-in in `app/api/branch/[...path]/route.ts`. Point
 * NEXT_PUBLIC_BRANCH_API_URL at the branch server and delete that route.
 *
 * Errors carry a machine `code`; the screen text for each lives in the catalogues as `err.<code>`.
 */

/** green / waiting / failed in the admin indicator. */
export type IntegrationStatus = "connected" | "pending" | "failed";

export type IntegrationResponse = {
  id: string;
  name: string;
  status: IntegrationStatus;
  /** ISO timestamp of the last health check, null if never checked. */
  lastCheckedAt: string | null;
  /** ISO timestamps of the last message sent to / received from the system, null if none yet. */
  lastSentAt: string | null;
  lastReceivedAt: string | null;
  /** Messages queued and not yet delivered. */
  waiting: number;
  /** Backend-composed reason when status is "failed". */
  message: string | null;
};

export type DeviceKind = "receipt-printer" | "kitchen-printer" | "cash-drawer";

export type DeviceResponse = {
  id: string;
  name: string;
  kind: DeviceKind;
  online: boolean;
};

export type RoleId = "waiter" | "cashier" | "supervisor" | "manager";
export type OutletType = "dineIn" | "counter" | "delivery";

export type Branch = { name: string; legalName: string; taxNumber: string; phone: string; address: string };
export type Outlet = { id: string; name: string; nameAr: string; code: string; type: OutletType; active: boolean };
/** An outlet the signed-in user may work in; `isDefault` marks their default. */
export type MyOutlet = Outlet & { isDefault: boolean };
export type PosUser = {
  id: string;
  name: string;
  username: string;
  role: RoleId;
  outlets: string[];
  defaultOutlet: string;
  active: boolean;
};
export type UserInput = Pick<PosUser, "name" | "username" | "role" | "outlets" | "defaultOutlet">;
export type RoleMatrix = { permissions: string[]; roles: Record<RoleId, string[]> };

/** `locked` is decided by the server (printed, paid, shift closed); the screen only reflects it. */
export type LockReason = "printed" | "paid" | "shift";
export type Order = {
  id: string;
  table: string;
  guests: number;
  total: string;
  discount: number;
  status: "open" | "printed" | "voided";
  locked: boolean;
  lockReason: LockReason | null;
};
export type ApprovalAction = "void" | "discount";
export type ApprovalInput = { orderId: string; action: ApprovalAction; pin: string; reason: string };

export type AuditChange = { field: string; before: string; after: string };
/** `event` is a catalogue key suffix, `params` are codes or plain names; the screen renders the sentence. */
export type AuditEntry = {
  id: string;
  event: string;
  params: Record<string, string>;
  actor: string;
  at: string;
  changes?: AuditChange[];
};

export type LoginResponse = {
  token: string;
  user: { id: string; name: string; username: string; role: RoleId; permissions: string[]; outlets: string[]; defaultOutlet: string };
};

const storage = new BrowserSessionStorage();

function localizeError(error: ApiError) {
  if (!error.code || typeof document === "undefined") return error;
  const language = document.cookie.includes("maharaja-language=ar") ? "ar" : "en";
  const key = `err.${error.code}`;
  const text = translateKey(language, key, (error.details as Record<string, string | number> | undefined) ?? undefined);
  if (text !== key) error.message = text;
  return error;
}

const client = new ApiClient({
  baseUrl: process.env.NEXT_PUBLIC_BRANCH_API_URL ?? "/api/branch",
  getToken: () => storage.read()?.tokens.accessToken ?? null,
  localizeError,
  // never serve or collapse a branch answer from the browser cache: two reads of the same URL must both reach the server
  fetchImpl: (input, init) => fetch(input, { ...init, cache: "no-store" }),
  // a 401 on the login call is a wrong password, not an expired session
  onUnauthorized: (url) => {
    if (typeof window !== "undefined" && !url?.includes("/auth/login")) window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  },
});

const enc = encodeURIComponent;

export const branchApi = {
  login: (username: string, password: string) => client.post<LoginResponse>("/auth/login", { username, password }),

  listIntegrations: () => client.get<IntegrationResponse[]>("/integrations"),
  listDevices: () => client.get<DeviceResponse[]>("/devices"),
  /** 204 on success, 503 if the device is unreachable. */
  testDevice: (id: string) => client.post<void>(`/devices/${enc(id)}/test`, {}),

  getBranch: () => client.get<Branch>("/branch"),
  saveBranch: (branch: Branch) => client.put<Branch>("/branch", branch),
  listOutlets: () => client.get<Outlet[]>("/outlets"),
  /** Active outlets the signed-in user may work in. */
  myOutlets: () => client.get<MyOutlet[]>("/me/outlets"),
  addOutlet: (input: Pick<Outlet, "name" | "nameAr" | "code" | "type">) => client.post<Outlet>("/outlets", input),
  setOutletActive: (id: string, active: boolean) => client.patch<Outlet>(`/outlets/${enc(id)}`, { active }),

  listUsers: () => client.get<PosUser[]>("/users"),
  addUser: (input: UserInput) => client.post<PosUser>("/users", input),
  updateUser: (id: string, input: Partial<UserInput> & { active?: boolean }) => client.patch<PosUser>(`/users/${enc(id)}`, input),

  getRoles: () => client.get<RoleMatrix>("/roles"),
  saveRole: (role: RoleId, permissions: string[]) => client.put<void>(`/roles/${role}`, { permissions }),

  /** null when the branch has no such order to show. */
  getOrder: (id: string) => client.get<Order | null>(`/orders/${enc(id)}`),
  /** 204 approved, 403 WRONG_PIN (details.left tries remain), 423 LOCKED_OUT. */
  approve: (input: ApprovalInput) => client.post<void>("/approvals", input),

  listAudit: () => client.get<AuditEntry[]>("/audit"),
};
