import { NextResponse, type NextRequest } from "next/server";
import type { DeviceResponse, IntegrationResponse } from "@/lib/branch-api";

/**
 * ponytail: mock of the branch server until POS-E0-BE lands; delete this file then.
 * Set the `pos-mock-scenario` cookie to `loading`, `empty`, `error` or `forbidden` to see those states.
 */

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

const INTEGRATIONS: IntegrationResponse[] = [
  { id: "office-system", name: "Office system", status: "connected", lastCheckedAt: new Date().toISOString(), lastSentAt: ago(2), lastReceivedAt: ago(1), waiting: 0, message: null },
  { id: "delivery-aggregator", name: "Delivery aggregator", status: "pending", lastCheckedAt: null, lastSentAt: null, lastReceivedAt: null, waiting: 3, message: null },
  { id: "eta-einvoice", name: "ETA e-invoice", status: "failed", lastCheckedAt: new Date().toISOString(), lastSentAt: ago(45), lastReceivedAt: ago(50), waiting: 12, message: "Certificate expired" },
];

const DEVICES: DeviceResponse[] = [
  { id: "receipt-1", name: "Front counter", kind: "receipt-printer", online: true },
  { id: "kitchen-1", name: "Hot kitchen", kind: "kitchen-printer", online: true },
  { id: "kitchen-2", name: "Cold kitchen", kind: "kitchen-printer", online: false },
  { id: "drawer-1", name: "Till 1", kind: "cash-drawer", online: true },
];

async function handle(req: NextRequest, path: string[]) {
  const scenario = req.cookies.get("pos-mock-scenario")?.value;
  await new Promise((r) => setTimeout(r, scenario === "loading" ? 6000 : 400));

  if (scenario === "forbidden") return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  if (scenario === "error") return NextResponse.json({ message: "Branch server unavailable" }, { status: 500 });

  const route = `${req.method} ${path.join("/")}`;
  if (route === "GET integrations") return NextResponse.json(scenario === "empty" ? [] : INTEGRATIONS);
  if (route === "GET devices") return NextResponse.json(scenario === "empty" ? [] : DEVICES);

  if (req.method === "POST" && path[0] === "devices" && path[2] === "test") {
    const device = DEVICES.find((d) => d.id === path[1]);
    if (!device) return NextResponse.json({ message: "Device not found" }, { status: 404 });
    if (!device.online) return NextResponse.json({ message: `${device.name} is offline` }, { status: 503 });
    return new NextResponse(null, { status: 204 });
  }

  return NextResponse.json({ message: "Not found" }, { status: 404 });
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return handle(req, (await params).path);
}
