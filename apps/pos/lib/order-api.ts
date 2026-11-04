import type { Channel, MenuItem, MenuPrice, SalesSettings } from "./menu-api";
import { NetworkError } from "@maharaja/api/errors";
import { BrowserSessionStorage } from "@maharaja/auth";
import { real } from "./branch-api";

/**
 * Orders for POS-E3 (POS-3.1 to POS-3.6). Prices and totals are shown locally for instant feedback,
 * then the server prices and validates the saved order again.
 */

/** `note` goes to the kitchen on the ticket ("no onion"). */
export type OrderLine = { itemId: string; sizeId: string; qty: number; unitPrice: number; taxRatePercent: number; note?: string };

export type Customer = { phone: string; name: string; address: string; zoneId: string };

export type OrderDraft = {
  channel: Channel;
  /** Dine-in only. */
  table?: string;
  /** App orders only: which app, and its own order number. */
  appCode?: string;
  appRef?: string;
  customer?: Customer;
  /** Delivery only. */
  zoneId?: string;
  lines: OrderLine[];
};

export type SentOrder = OrderDraft & { id: string; number: string; total: number; sentAtUtc: string; queued: boolean };

export type Totals = {
  subtotal: number;
  service: number;
  tax: number;
  delivery: number;
  /** What the rounding step added or took off. */
  rounding: number;
  total: number;
};

const cents = (n: number) => Math.round(n * 100) / 100;

/** POS-3.1: the channel is fixed once the first item is on the order. */
export const isChannelLocked = (lines: OrderLine[]) => lines.length > 0;

/**
 * The price a size sells at in this branch on this channel (and app), today.
 */
export function priceFor(
  prices: MenuPrice[],
  item: Pick<MenuItem, "id">,
  sizeId: string,
  channel: Channel,
  appCode: string | null,
): number | null {
  const current = prices.filter(
    (p) => p.itemId === item.id && p.sizeId === sizeId && p.channel === channel && p.status === "Current" && (channel !== "App" || p.appCode === appCode),
  );
  return current[0]?.price ?? null;
}

/**
 * POS-3.3: subtotal, service (dine-in only), tax per item on its line plus its share of the service,
 * the delivery fee, then the branch rounding step on the final total.
 */
export function orderTotals(lines: OrderLine[], channel: Channel, settings: Pick<SalesSettings, "serviceChargePercent" | "roundingStep">, deliveryFee: number): Totals {
  const serviceRate = channel === "DineIn" ? settings.serviceChargePercent / 100 : 0;
  const subtotal = cents(lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0));
  const service = cents(subtotal * serviceRate);
  const tax = cents(lines.reduce((sum, l) => sum + l.unitPrice * l.qty * (1 + serviceRate) * (l.taxRatePercent / 100), 0));
  const delivery = channel === "Delivery" ? cents(deliveryFee) : 0;
  const raw = cents(subtotal + service + tax + delivery);
  const step = settings.roundingStep;
  const total = step > 0 ? cents(Math.round(raw / step) * step) : raw;
  return { subtotal, service, tax, delivery, rounding: cents(total - raw), total };
}

type RealCustomer = { phone: string; name: string; address: string };
type RealOrder = { id: string; number: string; total: number; createdAtUtc: string };
type QueuedOrder = { userId: string; idempotencyKey: string; draft: OrderDraft; displayedTotal: number; queuedAtUtc: string };

const OFFLINE_ORDERS_KEY = "maharaja_pos_offline_orders";
const session = new BrowserSessionStorage();

const requestBody = (draft: OrderDraft) => ({
  channel: draft.channel,
  table: draft.table,
  appCode: draft.appCode,
  appReference: draft.appRef,
  customer: draft.customer ? { phone: draft.customer.phone, name: draft.customer.name, address: draft.customer.address } : undefined,
  zoneId: draft.zoneId,
  extraDeliveryFee: 0,
  lines: draft.lines.map((line) => ({ itemId: line.itemId, sizeId: line.sizeId, quantity: line.qty, note: line.note })),
});

function readQueue(): QueuedOrder[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(OFFLINE_ORDERS_KEY) ?? "[]") as QueuedOrder[];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedOrder[]) {
  if (queue.length) window.localStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(queue));
  else window.localStorage.removeItem(OFFLINE_ORDERS_KEY);
}

async function save(draft: OrderDraft, idempotencyKey: string) {
  return real.post<RealOrder>("/pos/orders", requestBody(draft), { idempotencyKey });
}

async function flushQueue(): Promise<boolean> {
  const userId = session.read()?.user.id;
  if (!userId) return false;
  let queue = readQueue();
  for (const queued of queue.filter((order) => order.userId === userId)) {
    try {
      await save(queued.draft, queued.idempotencyKey);
      queue = queue.filter((order) => order.idempotencyKey !== queued.idempotencyKey);
      writeQueue(queue);
    } catch (error) {
      return error instanceof NetworkError;
    }
  }
  return false;
}

let flushTimer: number | undefined;
function scheduleFlush() {
  if (typeof window === "undefined" || flushTimer !== undefined) return;
  flushTimer = window.setTimeout(async () => {
    flushTimer = undefined;
    if (await flushQueue()) scheduleFlush();
  }, 1_000);
}

if (typeof window !== "undefined") {
  window.addEventListener("online", scheduleFlush);
  if (window.navigator.onLine) queueMicrotask(scheduleFlush);
}

export const orderApi = {
  /** POS-3.4: customers whose phone contains these digits (3 or more). */
  findCustomers: async (phone: string): Promise<Customer[]> =>
    (await real.get<RealCustomer[]>(`/pos/customers?phone=${encodeURIComponent(phone)}`))
      .map((customer) => ({ ...customer, zoneId: "" })),
  /** Saves on the branch server, or queues locally with the same idempotency key while offline. */
  send: async (draft: OrderDraft, displayedTotal: number): Promise<SentOrder> => {
    const idempotencyKey = crypto.randomUUID();
    try {
      const saved = await save(draft, idempotencyKey);
      return { ...draft, id: saved.id, number: saved.number, total: saved.total, sentAtUtc: saved.createdAtUtc, queued: false };
    } catch (error) {
      if (!(error instanceof NetworkError)) throw error;
      const userId = session.read()?.user.id;
      if (!userId) throw error;
      const queuedAtUtc = new Date().toISOString();
      writeQueue([...readQueue(), { userId, idempotencyKey, draft, displayedTotal, queuedAtUtc }]);
      scheduleFlush();
      return { ...draft, id: `offline-${idempotencyKey}`, number: `LOCAL-${idempotencyKey.slice(0, 8).toUpperCase()}`, total: displayedTotal, sentAtUtc: queuedAtUtc, queued: true };
    }
  },
};
