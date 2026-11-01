import type { Channel, MenuItem, MenuPrice, SalesSettings } from "./menu-api";

/**
 * Orders for POS-E3 (POS-3.1 to POS-3.6). The order and customer endpoints are not built yet
 * (POS-E3-BE), so `orderApi` keeps them in this browser for now; swap its body for `real` calls
 * when they land. The menu, prices, zones and settings already come from the real API (`menuApi`).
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
 * The price a size sells at on this channel (and app), today: the outlet's own price if it has one,
 * otherwise the branch price. Null when it isn't sold there.
 */
export function priceFor(
  prices: MenuPrice[],
  item: Pick<MenuItem, "id">,
  sizeId: string,
  channel: Channel,
  appCode: string | null,
  outletId: string | null,
): number | null {
  const current = prices.filter(
    (p) => p.itemId === item.id && p.sizeId === sizeId && p.channel === channel && p.status === "Current" && (channel !== "App" || p.appCode === appCode),
  );
  const own = outletId ? current.find((p) => p.outletId === outletId) : undefined;
  return (own ?? current.find((p) => p.outletId === null))?.price ?? null;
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

/* --------------------------- stand-in store --------------------------- */

// ponytail: sample customers until the customer endpoints exist (POS-E3-BE)
const customers: Customer[] = [
  { phone: "01001234567", name: "Ahmed Samir", address: "12 Road 9, Maadi", zoneId: "" },
  { phone: "01005551212", name: "Mona Adel", address: "4 Brazil St, Zamalek", zoneId: "" },
  { phone: "01112223344", name: "Karim Fathy", address: "30 Merghany St, Heliopolis", zoneId: "" },
];
const sent: SentOrder[] = [];
const digitsOf = (phone: string) => phone.replace(/\D/g, "");

export const orderApi = {
  /** POS-3.4: customers whose phone contains these digits (3 or more). */
  findCustomers: async (phone: string): Promise<Customer[]> => {
    const digits = digitsOf(phone);
    return digits.length < 3 ? [] : customers.filter((c) => c.phone.includes(digits));
  },
  /** Saves the order; a new phone number is saved as a customer with it. */
  send: async (draft: OrderDraft, total: number): Promise<SentOrder> => {
    if (draft.lines.length === 0) throw new Error("An order needs at least one item.");
    const customer = draft.customer;
    if (customer && digitsOf(customer.phone).length === 11 && !customers.some((c) => c.phone === digitsOf(customer.phone))) {
      customers.push({ ...customer, phone: digitsOf(customer.phone) });
    }
    const order: SentOrder = {
      ...draft,
      id: crypto.randomUUID(),
      number: `ORD-${String(1001 + sent.length)}`,
      total,
      sentAtUtc: new Date().toISOString(),
    };
    sent.push(order);
    return order;
  },
};
