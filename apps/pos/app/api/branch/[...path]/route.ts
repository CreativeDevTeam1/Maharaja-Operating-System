import { NextResponse, type NextRequest } from "next/server";
import type {
  ApprovalInput,
  AuditChange,
  AuditEntry,
  Branch,
  DeviceResponse,
  IntegrationResponse,
  Order,
  Outlet,
  PosUser,
  RoleId,
  UserInput,
} from "@/lib/branch-api";
import { MANAGER_PROTECTED, PERMISSIONS } from "@/lib/permissions";

/**
 * ponytail: in-memory stand-in for the branch server until POS-E0-BE / POS-E1-BE land; delete this file then.
 * State lives on globalThis so it survives hot reloads and resets when the dev server restarts.
 * Set the `pos-mock-scenario` cookie to `loading`, `empty`, `error` or `forbidden` to see those states.
 */

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const ALL = PERMISSIONS.map((p) => p.code as string);
const PASSWORD = "Maharaja@2026";
const MANAGER_PIN = "1234";
const MAX_PIN_TRIES = 3;
const REASONS = ["customerChange", "kitchenError", "wrongEntry", "goodwill", "other"];

type Db = {
  branch: Branch;
  outlets: Outlet[];
  users: PosUser[];
  roles: Record<RoleId, string[]>;
  orders: Order[];
  audit: AuditEntry[];
  pinTries: Record<string, number>;
  integrations: IntegrationResponse[];
  devices: DeviceResponse[];
};

function seed(): Db {
  return {
    branch: {
      name: "Maharaja — Maadi",
      legalName: "Maharaja Food Services LLC",
      taxNumber: "123-456-789",
      phone: "+20 2 2520 1234",
      address: "12 Road 9, Maadi, Cairo",
    },
    outlets: [
      { id: "hall", name: "Main hall", nameAr: "الصالة الرئيسية", code: "HALL", type: "dineIn", active: true },
      { id: "terrace", name: "Terrace", nameAr: "التراس", code: "TER", type: "dineIn", active: true },
      { id: "counter", name: "Takeaway counter", nameAr: "كاونتر الطلبات الخارجية", code: "CNT", type: "counter", active: true },
      { id: "delivery", name: "Delivery desk", nameAr: "مكتب التوصيل", code: "DLV", type: "delivery", active: false },
    ],
    users: [
      { id: "u1", name: "Ahmed Samir", username: "ahmed.s", role: "waiter", outlets: ["hall", "terrace"], defaultOutlet: "hall", active: true },
      { id: "u2", name: "Omar Khaled", username: "omar.k", role: "cashier", outlets: ["counter"], defaultOutlet: "counter", active: true },
      { id: "u3", name: "Mona Kamal", username: "mona.k", role: "manager", outlets: ["hall", "terrace", "counter", "delivery"], defaultOutlet: "hall", active: true },
      { id: "u4", name: "Salma Nabil", username: "salma.n", role: "supervisor", outlets: ["hall"], defaultOutlet: "hall", active: false },
      { id: "u5", name: "Youssef Adel", username: "youssef.a", role: "supervisor", outlets: ["hall", "terrace"], defaultOutlet: "terrace", active: true },
    ],
    roles: {
      waiter: ["order.create"],
      cashier: ["order.create", "payment.take", "payment.reprint", "cash.openDrawer"],
      supervisor: ["order.create", "order.voidItem", "payment.take", "payment.reprint", "cash.openDrawer", "cash.closeShift"],
      manager: ALL,
    },
    orders: [
      { id: "1042", table: "7", guests: 4, total: "EGP 640.00", discount: 0, status: "printed", locked: true, lockReason: "printed" },
      { id: "1043", table: "3", guests: 2, total: "EGP 215.00", discount: 0, status: "open", locked: false, lockReason: null },
    ],
    audit: [
      {
        id: "a3", event: "roleChanged", params: { user: "Omar Khaled", from: "waiter", to: "cashier" }, actor: "Mona Kamal", at: ago(95),
        changes: [{ field: "role", before: "waiter", after: "cashier" }],
      },
      {
        id: "a2", event: "permissionGranted", params: { role: "cashier", permission: "payment.reprint" }, actor: "Mona Kamal", at: ago(140),
        changes: [{ field: "access", before: "notAllowed", after: "allowed" }],
      },
      { id: "a1", event: "loginFailed", params: { user: "ahmed.s" }, actor: "system", at: ago(200) },
    ],
    pinTries: {},
    integrations: [
      { id: "office-system", name: "Office system", status: "connected", lastCheckedAt: ago(0), lastSentAt: ago(2), lastReceivedAt: ago(1), waiting: 0, message: null },
      { id: "delivery-aggregator", name: "Delivery aggregator", status: "pending", lastCheckedAt: null, lastSentAt: null, lastReceivedAt: null, waiting: 3, message: null },
      { id: "eta-einvoice", name: "ETA e-invoice", status: "failed", lastCheckedAt: ago(0), lastSentAt: ago(45), lastReceivedAt: ago(50), waiting: 12, message: "Certificate expired" },
    ],
    devices: [
      { id: "receipt-1", name: "Front counter", kind: "receipt-printer", online: true },
      { id: "kitchen-1", name: "Hot kitchen", kind: "kitchen-printer", online: true },
      { id: "kitchen-2", name: "Cold kitchen", kind: "kitchen-printer", online: false },
      { id: "drawer-1", name: "Till 1", kind: "cash-drawer", online: true },
    ],
  };
}

const g = globalThis as unknown as { __posDb?: Db };
const db = (g.__posDb ??= seed());

const fail = (status: number, code: string, message: string, details?: unknown) =>
  NextResponse.json({ code, message, details }, { status });
const done = () => new NextResponse(null, { status: 204 });
const userOf = (token: string | null) => db.users.find((u) => `pos_${u.id}` === token);
const can = (user: PosUser, code: string) => db.roles[user.role].includes(code);
const outletNames = (ids: string[]) => ids.map((id) => db.outlets.find((o) => o.id === id)?.name ?? id).join(", ");
const record = (actor: string, event: string, params: Record<string, string>, changes?: AuditChange[]) =>
  db.audit.unshift({ id: `a${Date.now()}${db.audit.length}`, event, params, actor, at: new Date().toISOString(), changes });

async function handle(req: NextRequest, path: string[]) {
  const res = await respond(req, path);
  // an API answer must never be reused or collapsed with a parallel request for the same URL
  res.headers.set("Cache-Control", "no-store");
  return res;
}

async function respond(req: NextRequest, path: string[]) {
  const scenario = req.cookies.get("pos-mock-scenario")?.value;
  await new Promise((r) => setTimeout(r, scenario === "loading" ? 6000 : 300));
  const route = `${req.method} ${path.join("/")}`;
  const body = req.method === "GET" ? {} : await req.json().catch(() => ({}));

  if (route === "POST auth/login") {
    const name = String(body.username ?? "").trim().toLowerCase();
    const user = db.users.find((u) => u.username === name || `${u.username}@maharaja.com` === name);
    if (!user || body.password !== PASSWORD) {
      record("system", "loginFailed", { user: name || "?" });
      return fail(401, "INVALID_CREDENTIALS", "Wrong username or password.");
    }
    if (!user.active) return fail(403, "USER_INACTIVE", "This account is switched off.");
    const permissions = db.roles[user.role];
    return NextResponse.json({ token: `pos_${user.id}`, user: { ...user, permissions } });
  }

  const token = req.headers.get("authorization")?.replace("Bearer ", "") ?? null;
  const me = userOf(token);
  if (!me) return fail(401, "UNAUTHORIZED", "Sign in to continue.");
  if (scenario === "forbidden") return fail(403, "FORBIDDEN", "Forbidden");
  if (scenario === "error") return fail(500, "SERVER_ERROR", "Branch server unavailable");
  const empty = scenario === "empty";
  const need = (code: string) => (can(me, code) ? null : fail(403, "FORBIDDEN", "Forbidden"));
  const [a, b, c] = path;

  if (route === "GET me/outlets") {
    const mine = db.outlets.filter((o) => o.active && me.outlets.includes(o.id));
    return NextResponse.json(empty ? [] : mine.map((o) => ({ ...o, isDefault: o.id === me.defaultOutlet })));
  }

  if (a === "integrations" || a === "devices") {
    const denied = need(a === "devices" ? "admin.devices" : "admin.integrations");
    if (denied) return denied;
    if (req.method === "GET") return NextResponse.json(empty ? [] : a === "devices" ? db.devices : db.integrations);
    const device = db.devices.find((d) => d.id === b);
    if (c !== "test" || !device) return fail(404, "NOT_FOUND", "Device not found");
    if (!device.online) return fail(503, "DEVICE_OFFLINE", `${device.name} is offline`);
    return done();
  }

  if (a === "branch" || a === "outlets" || a === "users" || a === "roles") {
    const denied = need("admin.users");
    if (denied) return denied;
  }

  if (route === "GET branch") return NextResponse.json(db.branch);
  if (route === "PUT branch") {
    db.branch = { ...db.branch, ...body };
    return NextResponse.json(db.branch);
  }

  if (route === "GET outlets") return NextResponse.json(empty ? [] : db.outlets);
  if (route === "POST outlets") {
    if (!body.name?.trim() || !body.code?.trim()) return fail(422, "VALIDATION", "Name and code are required.");
    const code = String(body.code).trim().toUpperCase();
    if (db.outlets.some((o) => o.code === code)) return fail(409, "OUTLET_CODE_TAKEN", "That outlet code is already used.");
    const outlet: Outlet = { id: `o${Date.now()}`, name: body.name.trim(), nameAr: (body.nameAr ?? body.name).trim(), code, type: body.type ?? "counter", active: true };
    db.outlets.push(outlet);
    return NextResponse.json(outlet, { status: 201 });
  }
  if (req.method === "PATCH" && a === "outlets") {
    const outlet = db.outlets.find((o) => o.id === b);
    if (!outlet) return fail(404, "NOT_FOUND", "Outlet not found");
    outlet.active = Boolean(body.active);
    return NextResponse.json(outlet);
  }

  if (route === "GET users") return NextResponse.json(empty ? [] : db.users);
  if (route === "POST users") {
    const input = body as UserInput;
    const problem = validateUser(input);
    if (problem) return problem;
    const user: PosUser = { id: `u${Date.now()}`, ...pick(input), username: input.username.trim() || input.name.trim().toLowerCase().replace(/\s+/g, "."), active: true };
    db.users.push(user);
    record(me.name, "userCreated", { user: user.name, role: user.role });
    return NextResponse.json(user, { status: 201 });
  }
  if (req.method === "PATCH" && a === "users") {
    const user = db.users.find((u) => u.id === b);
    if (!user) return fail(404, "NOT_FOUND", "User not found");
    const next = { ...user, ...body } as PosUser;
    const problem = validateUser(next);
    if (problem) return problem;
    const lastManager = user.role === "manager" && user.active && (!next.active || next.role !== "manager");
    if (lastManager && db.users.filter((u) => u.role === "manager" && u.active).length <= 1) {
      return fail(409, "LAST_MANAGER", "At least one active manager is required.");
    }
    if (user.role !== next.role) {
      record(me.name, "roleChanged", { user: user.name, from: user.role, to: next.role }, [{ field: "role", before: user.role, after: next.role }]);
    }
    if (user.outlets.join() !== next.outlets.join()) {
      record(me.name, "outletsChanged", { user: user.name }, [{ field: "outlets", before: outletNames(user.outlets), after: outletNames(next.outlets) }]);
    }
    if (user.active !== next.active) {
      record(me.name, next.active ? "userActivated" : "userDeactivated", { user: user.name }, [
        { field: "status", before: user.active ? "active" : "inactive", after: next.active ? "active" : "inactive" },
      ]);
    }
    Object.assign(user, next);
    return NextResponse.json(user);
  }

  if (route === "GET roles") return NextResponse.json(empty ? { permissions: [], roles: {} } : { permissions: ALL, roles: db.roles });
  if (req.method === "PUT" && a === "roles") {
    const role = b as RoleId;
    const next: string[] = (body.permissions ?? []).filter((code: string) => ALL.includes(code));
    if (!db.roles[role]) return fail(404, "NOT_FOUND", "Role not found");
    if (role === "manager" && MANAGER_PROTECTED.some((code) => !next.includes(code))) {
      return fail(422, "MANAGER_PROTECTED", "Managers must keep user and audit access.");
    }
    const before = db.roles[role];
    for (const code of ALL) {
      const was = before.includes(code);
      const now = next.includes(code);
      if (was === now) continue;
      record(me.name, now ? "permissionGranted" : "permissionRevoked", { role, permission: code }, [
        { field: "access", before: was ? "allowed" : "notAllowed", after: now ? "allowed" : "notAllowed" },
      ]);
    }
    db.roles[role] = next;
    return done();
  }

  if (route.startsWith("GET orders/")) {
    if (empty) return NextResponse.json(null);
    const order = db.orders.find((o) => o.id === b);
    return order ? NextResponse.json(order) : fail(404, "NOT_FOUND", "Order not found");
  }

  if (route === "POST approvals") {
    const input = body as ApprovalInput;
    const order = db.orders.find((o) => o.id === input.orderId);
    if (!order) return fail(404, "NOT_FOUND", "Order not found");
    const needed = input.action === "void" ? "order.voidItem" : "order.discount";
    if (!can(me, needed)) return fail(403, "FORBIDDEN", "Forbidden");
    if (!REASONS.includes(input.reason)) return fail(422, "VALIDATION", "Pick a reason.");
    if ((db.pinTries[me.id] ?? 0) >= MAX_PIN_TRIES) return fail(423, "LOCKED_OUT", "Too many wrong PIN tries.");
    const manager = db.users.find((u) => u.role === "manager" && u.active);
    if (input.pin !== MANAGER_PIN || !manager) {
      const used = (db.pinTries[me.id] = (db.pinTries[me.id] ?? 0) + 1);
      if (used >= MAX_PIN_TRIES) {
        record(me.name, "approvalDenied", { order: order.id });
        return fail(423, "LOCKED_OUT", "Too many wrong PIN tries.");
      }
      return fail(403, "WRONG_PIN", "Wrong PIN.", { left: MAX_PIN_TRIES - used });
    }
    db.pinTries[me.id] = 0;
    if (input.action === "void") {
      record(me.name, "orderVoided", { order: order.id, reason: input.reason, approver: manager.name }, [
        { field: "orderStatus", before: order.status, after: "voided" },
        { field: "reason", before: "—", after: input.reason },
      ]);
      order.status = "voided";
      order.locked = true;
      order.lockReason = null;
    } else {
      record(me.name, "discountApplied", { order: order.id, reason: input.reason, approver: manager.name }, [
        { field: "discount", before: `${order.discount}%`, after: "10%" },
        { field: "reason", before: "—", after: input.reason },
      ]);
      order.discount = 10;
    }
    return done();
  }

  if (route === "GET audit") {
    const denied = need("admin.audit");
    return denied ?? NextResponse.json(empty ? [] : db.audit);
  }

  return fail(404, "NOT_FOUND", "Not found");
}

const pick = ({ name, role, outlets, defaultOutlet }: UserInput) => ({ name: name.trim(), role, outlets, defaultOutlet });

/** The default outlet must be one of the user's outlets; a user needs at least one. */
function validateUser(user: UserInput) {
  if (!user.name?.trim()) return fail(422, "VALIDATION", "Name is required.");
  if (!user.outlets?.length) return fail(422, "OUTLETS_REQUIRED", "Pick at least one outlet.");
  if (!user.outlets.includes(user.defaultOutlet)) return fail(422, "DEFAULT_NOT_IN_OUTLETS", "The default outlet must be one of the user's outlets.");
  return null;
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}
export async function PUT(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}
export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}
