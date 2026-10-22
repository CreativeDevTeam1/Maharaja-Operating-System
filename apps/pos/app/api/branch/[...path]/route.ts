import { NextResponse, type NextRequest } from "next/server";
import type { DeviceResponse, IntegrationResponse, Order } from "@/lib/branch-api";
import { toScreenCodes } from "@/lib/permissions";

/**
 * ponytail: in-memory stand-in for the parts the Maharaja API has no endpoints for yet: orders,
 * printers / cash drawers and integration status. Everything else (sign-in, branch, outlets, users,
 * roles, approvals, audit) is the real API, see lib/branch-api.ts. Delete this file when those land.
 * State lives on globalThis so it survives hot reloads and resets when the dev server restarts.
 */

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const REASONS = ["customerChange", "kitchenError", "wrongEntry", "goodwill", "other"];

type Db = { orders: Order[]; integrations: IntegrationResponse[]; devices: DeviceResponse[] };

function seed(): Db {
  return {
    orders: [
      { id: "1042", table: "7", guests: 4, total: "EGP 640.00", discount: 0, status: "printed", locked: true, lockReason: "printed" },
      { id: "1043", table: "3", guests: 2, total: "EGP 215.00", discount: 0, status: "open", locked: false, lockReason: null },
    ],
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
if (!g.__posDb || !("orders" in g.__posDb) || "users" in g.__posDb) g.__posDb = seed();
const db = g.__posDb;

const fail = (status: number, code: string, message: string) => NextResponse.json({ code, message }, { status });
const done = () => new NextResponse(null, { status: 204 });

/** The stand-in only reads which permissions the real API put in the token; it does not verify the signature. */
function screenCodes(token: string) {
  try {
    const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    const real: string[] = [claims.permission ?? []].flat();
    return toScreenCodes(real, Boolean(claims.outlet));
  } catch {
    return null;
  }
}

async function respond(req: NextRequest, path: string[]) {
  await new Promise((r) => setTimeout(r, 300));
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const codes = token ? screenCodes(token) : null;
  if (!codes) return fail(401, "UNAUTHORIZED", "Sign in to continue.");

  const body = req.method === "GET" ? {} : await req.json().catch(() => ({}));
  const [a, b, c] = path;

  if (a === "integrations" || a === "devices") {
    if (!codes.includes(a === "devices" ? "admin.devices" : "admin.integrations")) return fail(403, "FORBIDDEN", "Forbidden");
    if (req.method === "GET") return NextResponse.json(a === "devices" ? db.devices : db.integrations);
    // reviewer control: cut or restore an outside system so the status screen can be tested (SCRUM-10, T-E0-FE-03)
    const integration = db.integrations.find((i) => i.id === b);
    if (a === "integrations" && c === "simulate" && integration) {
      Object.assign(integration, { status: body.down ? "failed" : "connected", message: null, lastCheckedAt: ago(0) });
      return done();
    }
    const device = db.devices.find((d) => d.id === b);
    if (c !== "test" || !device) return fail(404, "NOT_FOUND", "Not found");
    if (!device.online) return fail(503, "DEVICE_OFFLINE", `${device.name} is offline`);
    return done();
  }

  if (a === "orders") {
    const order = db.orders.find((o) => o.id === b);
    if (!order) return fail(404, "NOT_FOUND", "Order not found");
    if (req.method === "GET") return NextResponse.json(order);
    // the manager's PIN was already checked by the real API; here the approved action reaches the order
    if (!REASONS.includes(body.reason)) return fail(422, "VALIDATION", "Pick a reason.");
    if (c === "void") Object.assign(order, { status: "voided", locked: true, lockReason: null });
    else if (c === "discount") order.discount = 10;
    else return fail(404, "NOT_FOUND", "Not found");
    return done();
  }

  return fail(404, "NOT_FOUND", "Not found");
}

async function handle(req: NextRequest, path: string[]) {
  const res = await respond(req, path);
  // an API answer must never be reused or collapsed with a parallel request for the same URL
  res.headers.set("Cache-Control", "no-store");
  return res;
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}
