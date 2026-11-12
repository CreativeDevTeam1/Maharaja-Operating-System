import { ApiClient } from "@maharaja/api/client";
import { ApiError } from "@maharaja/api/errors";
import { BrowserSessionStorage } from "@maharaja/auth";
import { translateKey } from "./i18n";
import { POS_ROLES, toScreenCodes } from "./permissions";

/**
 * What the POS screens read and write.
 *
 * Sign-in, branch, users, roles, manager approval and the audit log talk to the real Maharaja
 * API (proxied at `/api/real`, see next.config.ts). Devices and integrations still use the
 * in-memory stand-in in `app/api/branch/[...path]/route.ts`.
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
export type PosUser = { id: string; name: string; username: string; role: string; roleId: string };
export type UserInput = { name: string; username: string; email: string; password: string; roleId: string };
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
  /** The kind of record that changed, used for the filter. */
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

type RealLogin = { token: string; id: string; username: string; branchId: string | null; role: string; permissions: string[] };
type RealBranch = { id: string; code: string; name: string; address: string | null; phone: string | null; taxRegistrationNumber: string | null; isActive: boolean };
type RealPosUser = { userId: string; username: string; fullName: string; roleId: string; roleName: string };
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

/** The real API words some failures with times or counts in them; fold those into one code per rule. */
function normalizeCode(code: string) {
  if (code.startsWith("TOO_MANY_WRONG_PINS") || code.startsWith("THE_APPROVERS_PIN_IS_LOCKED")) return "PIN_LOCKED";
  if (/^CATEGORY_.+_ALREADY_EXISTS_IN_BRANCH_/.test(code)) return "CATEGORY_NAME_TAKEN";
  if (/^ITEM_.+_ALREADY_EXISTS_IN_THIS_CATEGORY$/.test(code)) return "ITEM_NAME_TAKEN";
  if (code.startsWith("THE_ITEM_ALREADY_HAS_A_SIZE_NAMED_")) return "SIZE_NAME_TAKEN";
  if (code.startsWith("THE_CHANGE_WOULD_MAKE_A_PRICE_OF_")) return "PRICE_WOULD_GO_NEGATIVE";
  if (/^DELIVERY_ZONE_.+_ALREADY_EXISTS_IN_BRANCH_/.test(code)) return "ZONE_NAME_TAKEN";
  // E5: messages that name the table or the status
  if (/^TABLE_.+_IS_ALREADY_OPEN$/.test(code)) return "TABLE_ALREADY_OPEN";
  if (/^TABLE_.+_(ALREADY_HAS_A_CHECK|HAS_AN_OPEN_CHECK)/.test(code)) return "TABLE_HAS_A_CHECK";
  if (/^TABLE_.+_IS_NOT_IN_USE$/.test(code)) return "TABLE_NOT_IN_USE";
  if (/^TABLE_.+_ALREADY_EXISTS$/.test(code)) return "TABLE_NUMBER_TAKEN";
  if (/^A_[A-Z]+_ORDER_IS_LOCKED_AND_CANNOT_BE_EDITED$/.test(code)) return "ORDER_LOCKED";
  if (code.startsWith("THE_PARTS_MUST_ADD_UP_TO_THE_CHECK_TOTAL")) return "PARTS_MUST_ADD_UP";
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
const asBranch = (b: RealBranch): Branch => ({ id: b.id, code: b.code, name: b.name, taxNumber: b.taxRegistrationNumber ?? "", phone: b.phone ?? "", address: b.address ?? "", active: b.isActive });
const roleName = (id: string) => POS_ROLES.find((r) => r.id === id)?.name ?? id;
const currentBranch = () => real.get<RealBranch>("/pos/branches/current");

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
  /** Signs in directly; the server derives the branch from the user account. */
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const login = await real.post<RealLogin>("/identity/auth/login", { username, password });
    return { token: login.token, user: { id: login.id, name: login.username, username: login.username, role: login.role, permissions: toScreenCodes(login.permissions, Boolean(login.branchId)) } };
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
  listUsers: async (): Promise<PosUser[]> =>
    (await real.get<RealPosUser[]>("/pos/users")).map((user) => ({ id: user.userId, name: user.fullName, username: user.username, role: user.roleName, roleId: user.roleId })),
  addUser: async (input: UserInput): Promise<PosUser> => {
    const created = await real.post<{ id: string }>("/pos/users", { username: input.username, email: input.email, fullName: input.name, password: input.password, roleId: input.roleId });
    return { id: created.id, name: input.name, username: input.username, role: roleName(input.roleId), roleId: input.roleId };
  },
  updateUser: async (prev: PosUser, next: { roleId: string }): Promise<PosUser> => {
    const updated = await real.put<RealPosUser>(`/pos/users/${prev.id}`, next);
    return { id: updated.userId, name: updated.fullName, username: updated.username, role: updated.roleName, roleId: updated.roleId };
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
