import type { Channel, MenuItem, MenuPrice, SalesSettings } from "./menu-api";
import { real } from "./branch-api";

/**
 * Orders for POS-E3 (POS-3.1 to POS-3.6). Prices and totals are shown locally for instant feedback,
 * then the server prices and validates the saved order again.
 */

export type OrderLine = { itemId: string; sizeId: string; qty: number; unitPrice: number; taxRatePercent: number };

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

export type SentOrder = OrderDraft & { id: string; number: string; total: number; sentAtUtc: string };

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

export const orderApi = {
  /** POS-3.4: customers whose phone contains these digits (3 or more). */
  findCustomers: async (phone: string): Promise<Customer[]> =>
    (await real.get<RealCustomer[]>(`/pos/customers?phone=${encodeURIComponent(phone)}`))
      .map((customer) => ({ ...customer, zoneId: "" })),
  /** Saves the order on the branch server; a new phone number is saved as a customer with it. */
  send: async (draft: OrderDraft, _displayedTotal: number): Promise<SentOrder> => {
    const saved = await real.post<RealOrder>("/pos/orders", {
      channel: draft.channel,
      table: draft.table,
      appCode: draft.appCode,
      appReference: draft.appRef,
      customer: draft.customer ? { phone: draft.customer.phone, name: draft.customer.name, address: draft.customer.address } : undefined,
      zoneId: draft.zoneId,
      extraDeliveryFee: 0,
      lines: draft.lines.map((line) => ({ itemId: line.itemId, sizeId: line.sizeId, quantity: line.qty })),
    });
    const order: SentOrder = { ...draft, id: saved.id, number: saved.number, total: saved.total, sentAtUtc: saved.createdAtUtc };
    return order;
  },
};
