import { ApiClient } from "@maharaja/api/client";
import { ApiError } from "@maharaja/api/errors";
import { BrowserSessionStorage } from "@maharaja/auth";
import { translateKey } from "./i18n";
import { POS_ROLES, toScreenCodes } from "./permissions";

/**
 * What the POS screens read and write.
 *
 * Sign-in, branch, outlets, users, roles, manager approval and the audit log talk to the real Maharaja
 * API (proxied at `/api/real`, see next.config.ts). Orders, devices and integrations have no endpoints
 * there yet, so they still use the in-memory stand-in in `app/api/branch/[...path]/route.ts`.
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

export type Branch = { id: string; code: string; name: string; taxNumber: string; phone: string; address: string; active: boolean };
export type Outlet = { id: string; name: string; code: string; active: boolean };
/** An outlet the signed-in user may work in; `isDefault` marks the one they start in. */
export type MyOutlet = Outlet & { isDefault: boolean };
export type PosUser = { id: string; name: string; username: string; role: string; roleId: string; outlets: string[] };
export type UserInput = { name: string; username: string; email: string; password: string; roleId: string; outlets: string[] };
export type PosPermission = { code: string; name: string; description: string };
/** `grants` is keyed by role id and holds POS permission codes only. */
export type RoleMatrix = { permissions: PosPermission[]; roles: { id: string; name: string }[]; grants: Record<string, string[]> };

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
export type ApprovalInput = { orderId: string; action: ApprovalAction; approver: string; pin: string; reason: string };

export type AuditChange = { field: string; before: string; after: string };
/** `event` is a catalogue key suffix, `params` are codes or plain names; the screen renders the sentence. */
export type AuditEntry = {
  id: string;
  event: string;
  /** The kind of record that changed (Branch, Outlet, ...), used for the filter. */
  entity: string;
  params: Record<string, string>;
  actor: string;
  at: string;
  changes?: AuditChange[];
};

export type LoginResponse = {
  token: string;
  user: { id: string; name: string; username: string; role: string; permissions: string[] };
};

type RealLogin = { token: string; id: string; username: string; role: string; permissions: string[] };
type RealMyOutlet = { outletId: string; outletCode: string; outletName: string; branchCode: string; roleName: string };
type RealSelect = { token: string; outletId: string; roleName: string; permissions: string[] };
type RealBranch = { id: string; code: string; name: string; address: string | null; phone: string | null; taxRegistrationNumber: string | null; isActive: boolean };
type RealOutlet = { id: string; code: string; name: string; isActive: boolean };
type RealOutletUser = { userId: string; username: string; fullName: string; roleId: string; roleName: string };
type RealRole = { id: string; name: string; permissions: string[] };
type RealAudit = {
  id: string;
  occurredAtUtc: string;
  actorName: string | null;
  entityType: string;
  operation: string;
  changes: Record<string, unknown>;
};

const storage = new BrowserSessionStorage();
export const OUTLET_KEY = "pos-outlet";

/** The real API words some failures with times or counts in them; fold those into one code per rule. */
function normalizeCode(code: string) {
  if (code.startsWith("TOO_MANY_WRONG_PINS") || code.startsWith("THE_APPROVERS_PIN_IS_LOCKED")) return "PIN_LOCKED";
  if (/^CATEGORY_.+_ALREADY_EXISTS_IN_BRANCH_/.test(code)) return "CATEGORY_NAME_TAKEN";
  if (/^ITEM_.+_ALREADY_EXISTS_IN_THIS_CATEGORY$/.test(code)) return "ITEM_NAME_TAKEN";
  if (code.startsWith("THE_ITEM_ALREADY_HAS_A_SIZE_NAMED_")) return "SIZE_NAME_TAKEN";
  if (code.startsWith("THE_CHANGE_WOULD_MAKE_A_PRICE_OF_")) return "PRICE_WOULD_GO_NEGATIVE";
  if (/^DELIVERY_ZONE_.+_ALREADY_EXISTS_IN_BRANCH_/.test(code)) return "ZONE_NAME_TAKEN";
  return code;
}

function localizeError(error: ApiError) {
  if (!error.code || typeof document === "undefined") return error;
  const language = document.cookie.includes("maharaja-language=ar") ? "ar" : "en";
  const key = `err.${normalizeCode(error.code)}`;
  const text = translateKey(language, key, (error.details as Record<string, string | number> | undefined) ?? undefined);
  if (text !== key) error.message = text;
  return error;
}

/** An error the state switch forces on a screen, worded like a real one. */
export const forcedError = (status: 403 | 500) => localizeError(new ApiError("Reviewer-forced state", status, status === 403 ? "FORBIDDEN" : "SERVER_ERROR"));

const options = {
  getToken: () => storage.read()?.tokens.accessToken ?? null,
  localizeError,
  // never serve or collapse an answer from the browser cache: two reads of the same URL must both reach the server
  fetchImpl: ((input, init) => fetch(input, { ...init, cache: "no-store" })) as typeof fetch,
  // a 401 on the login call is a wrong password, not an expired session
  onUnauthorized: (url?: string) => {
    if (typeof window !== "undefined" && !url?.includes("/auth/login")) window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  },
};
export const real = new ApiClient({ baseUrl: process.env.NEXT_PUBLIC_BRANCH_API_URL ?? "/api/real", ...options });
const standIn = new ApiClient({ baseUrl: "/api/branch", ...options });

const enc = encodeURIComponent;
const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });
const asBranch = (b: RealBranch): Branch => ({ id: b.id, code: b.code, name: b.name, taxNumber: b.taxRegistrationNumber ?? "", phone: b.phone ?? "", address: b.address ?? "", active: b.isActive });
const asOutlet = (o: RealOutlet): Outlet => ({ id: o.id, name: o.name, code: o.code, active: o.isActive });
const roleName = (id: string) => POS_ROLES.find((r) => r.id === id)?.name ?? id;

const remember = (outletId: string) => {
  try {
    window.localStorage.setItem(OUTLET_KEY, outletId);
  } catch {
    // storage blocked: the choice lasts until reload
  }
};

/** The outlet the session works in, as remembered at sign-in or on switching. */
export const storedOutlet = () => {
  try {
    return window.localStorage.getItem(OUTLET_KEY);
  } catch {
    return null;
  }
};

/**
 * The branch of the outlet the user is working in, like every menu and price call; the first branch they
 * may see when they work in none.
 */
const currentBranch = async () => {
  const [branches, mine] = await Promise.all([
    real.get<RealBranch[]>("/pos/branches"),
    real.get<RealMyOutlet[]>("/pos/session/outlets").catch(() => [] as RealMyOutlet[]),
  ]);
  const code = (mine.find((o) => o.outletId === storedOutlet()) ?? mine[0])?.branchCode;
  return branches.find((b) => b.code === code) ?? branches[0] ?? null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
const HIDDEN_FIELDS = /^(Id|.*AtUtc)$/;
const show = (value: unknown) => (value === null || value === undefined || value === "" ? "—" : String(value));

/** The server logs `{ Field: value }` for new and removed rows and `{ Field: { old, new } }` for edits. */
function toChanges(raw: Record<string, unknown>): AuditChange[] {
  return Object.entries(raw).flatMap(([field, value]) => {
    if (value && typeof value === "object" && "old" in value && "new" in value) {
      const { old, new: next } = value as { old: unknown; new: unknown };
      return [{ field, before: show(old), after: show(next) }];
    }
    if (HIDDEN_FIELDS.test(field) || (typeof value === "string" && UUID.test(value)) || value === null) return [];
    return [{ field, before: "—", after: show(value) }];
  });
}

function toAuditEntry(row: RealAudit): AuditEntry {
  const changes = toChanges(row.changes ?? {});
  const approval = row.entityType === "ManagerApproval" && row.operation === "created";
  const removed = row.operation === "deleted";
  return {
    id: row.id,
    entity: row.entityType,
    event: approval ? "approvalGranted" : "entity",
    params: approval ? { action: show(row.changes?.Action), reason: show(row.changes?.Reason) } : { entity: row.entityType, operation: row.operation },
    actor: row.actorName ?? "system",
    at: row.occurredAtUtc,
    changes: (removed ? changes.map((c) => ({ ...c, before: c.after, after: "—" })) : changes).filter((c) => c.before !== c.after),
  };
}

export const branchApi = {
  /** Signs in, then picks the user's first outlet so the token carries their outlet permissions. */
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const login = await real.post<RealLogin>("/identity/auth/login", { username, password });
    let { token, role, permissions } = login;
    let hasOutlet = false;
    const mine = await real.get<RealMyOutlet[]>("/pos/session/outlets", bearer(login.token)).catch(() => []);
    if (mine[0]) {
      const picked = await real.post<RealSelect>("/pos/session/outlet", { outletId: mine[0].outletId }, bearer(login.token));
      ({ token, permissions } = picked);
      role = picked.roleName;
      hasOutlet = true;
      remember(picked.outletId);
    }
    return { token, user: { id: login.id, name: login.username, username: login.username, role, permissions: toScreenCodes(permissions, hasOutlet) } };
  },

  listIntegrations: () => standIn.get<IntegrationResponse[]>("/integrations"),
  /** Stand-in only: marks an outside system as cut (failed) or back (connected) for testing. */
  simulateIntegration: (id: string, down: boolean) => standIn.post<void>(`/integrations/${enc(id)}/simulate`, { down }),
  listDevices: () => standIn.get<DeviceResponse[]>("/devices"),
  /** 204 on success, 503 if the device is unreachable. */
  testDevice: (id: string) => standIn.post<void>(`/devices/${enc(id)}/test`, {}),

  /** null when no branch exists yet. */
  getBranch: async (): Promise<Branch | null> => {
    const branch = await currentBranch();
    return branch ? asBranch(branch) : null;
  },
  saveBranch: async (branch: Branch) =>
    asBranch(await real.put<RealBranch>(`/pos/branches/${branch.id}`, { name: branch.name, address: branch.address, phone: branch.phone, taxRegistrationNumber: branch.taxNumber, isActive: branch.active })),
  listOutlets: async (): Promise<Outlet[]> => {
    const branch = await currentBranch();
    return branch ? (await real.get<RealOutlet[]>(`/pos/branches/${branch.id}/outlets`)).map(asOutlet) : [];
  },
  /** Outlets the signed-in user may work in; the first is where they start. */
  myOutlets: async (): Promise<MyOutlet[]> =>
    (await real.get<RealMyOutlet[]>("/pos/session/outlets")).map((o, i) => ({ id: o.outletId, name: o.outletName, code: o.outletCode, active: true, isDefault: i === 0 })),
  /** Switches the token to another outlet so its permissions apply; the caller reloads the page. */
  selectOutlet: async (outletId: string) => {
    const picked = await real.post<RealSelect>("/pos/session/outlet", { outletId });
    const session = storage.read();
    if (session) storage.write({ ...session, tokens: { ...session.tokens, accessToken: picked.token }, user: { ...session.user, permissions: toScreenCodes(picked.permissions, true) } });
    remember(outletId);
  },
  addOutlet: async (input: Pick<Outlet, "name" | "code">) => {
    const branch = await currentBranch();
    if (!branch) throw new Error("No branch yet.");
    return asOutlet(await real.post<RealOutlet>(`/pos/branches/${branch.id}/outlets`, input));
  },
  setOutletActive: async (outlet: Outlet, active: boolean) => asOutlet(await real.put<RealOutlet>(`/pos/outlets/${outlet.id}`, { name: outlet.name, isActive: active })),

  /** POS users are the people assigned to an outlet; one row per person with every outlet they work in. */
  listUsers: async (): Promise<PosUser[]> => {
    const outlets = await branchApi.listOutlets();
    const lists = await Promise.all(outlets.map((o) => real.get<RealOutletUser[]>(`/pos/outlets/${o.id}/users`)));
    const users = new Map<string, PosUser>();
    lists.forEach((list, i) =>
      list.forEach((u) => {
        const user = users.get(u.userId) ?? { id: u.userId, name: u.fullName, username: u.username, role: u.roleName, roleId: u.roleId, outlets: [] };
        user.outlets.push(outlets[i].id);
        users.set(u.userId, user);
      }),
    );
    return [...users.values()];
  },
  addUser: async (input: UserInput): Promise<PosUser> => {
    const created = await real.post<{ id: string }>("/pos/users", { username: input.username, email: input.email, fullName: input.name, password: input.password, roleId: input.roleId });
    await Promise.all(input.outlets.map((o) => real.put(`/pos/outlets/${o}/users`, { userId: created.id, roleId: input.roleId })));
    return { id: created.id, name: input.name, username: input.username, role: roleName(input.roleId), roleId: input.roleId, outlets: input.outlets };
  },
  /** Moves a user between outlets and/or roles. Name and sign-in details are managed in the identity admin. */
  updateUser: async (prev: PosUser, next: { roleId: string; outlets: string[] }): Promise<PosUser> => {
    const removed = prev.outlets.filter((o) => !next.outlets.includes(o));
    const changed = next.outlets.filter((o) => !prev.outlets.includes(o) || prev.roleId !== next.roleId);
    await Promise.all(removed.map((o) => real.delete(`/pos/outlets/${o}/users/${prev.id}`)));
    await Promise.all(changed.map((o) => real.put(`/pos/outlets/${o}/users`, { userId: prev.id, roleId: next.roleId })));
    return { ...prev, roleId: next.roleId, role: roleName(next.roleId), outlets: next.outlets };
  },

  getRoles: async (): Promise<RoleMatrix> => {
    const [roles, catalog] = await Promise.all([real.get<RealRole[]>("/identity/users/roles"), real.get<PosPermission[]>("/identity/users/permissions")]);
    const shown = roles.filter((r) => POS_ROLES.some((p) => p.id === r.id));
    return {
      permissions: catalog.filter((p) => p.code.startsWith("pos_")),
      roles: shown.map((r) => ({ id: r.id, name: r.name })),
      grants: Object.fromEntries(shown.map((r) => [r.id, r.permissions.filter((c) => c.startsWith("pos_"))])),
    };
  },
  /** Replaces the role's POS permissions and keeps whatever other-module permissions it already has. */
  saveRole: async (roleId: string, permissions: string[]) => {
    const role = (await real.get<RealRole[]>("/identity/users/roles")).find((r) => r.id === roleId);
    if (!role) throw new Error("Role not found.");
    await real.put<void>(`/identity/users/roles/${roleId}/permissions`, { permissions: [...role.permissions.filter((c) => !c.startsWith("pos_")), ...permissions] });
  },

  /** null when the branch has no such order to show. */
  getOrder: (id: string) => standIn.get<Order | null>(`/orders/${enc(id)}`),
  /**
   * The real API checks the approver's PIN and records the approval; then the stand-in applies it to the order.
   * Resolves with the approver's name.
   */
  approve: async ({ orderId, action, approver, pin, reason }: ApprovalInput) => {
    const approval = await real.post<{ approvedByName: string }>("/pos/approvals", { action, reason, approverUsername: approver.trim(), pin, targetEntityType: "Order" });
    await standIn.post<void>(`/orders/${enc(orderId)}/${action}`, { reason });
    return approval.approvedByName;
  },

  listAudit: async (): Promise<AuditEntry[]> => {
    const page = await real.get<{ items: RealAudit[] }>("/pos/audit?pageSize=200");
    return page.items.map(toAuditEntry).sort((a, b) => b.at.localeCompare(a.at));
  },
};
