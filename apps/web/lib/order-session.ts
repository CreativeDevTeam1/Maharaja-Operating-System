import type { SpiceOptionId } from "@/lib/menu-data";
import type { AddressLocation } from "@/lib/google-places";

export const ORDER_SESSION_KEY = "maharaja-web-order";

export const ORDER_SESSION_UPDATED_EVENT = "maharaja-order-updated";

export type OrderStep = "home" | "pickup" | "delivery";

export type OrderLine = {
  dishId: string;
  spiceId?: SpiceOptionId;
  unitPrice: number;
  quantity: number;
};

export type OrderGuest = {
  name: string;
  phone: string;
  note?: string;
};

export type OrderSession = {
  step: OrderStep;
  orderType?: "pickup" | "delivery";
  branchId?: string;
  addressDraft?: string;
  addressLocation?: AddressLocation;
  lines?: OrderLine[];
  guest?: OrderGuest;
  orderNumber?: string;
};

const STEP_VALUES: OrderStep[] = ["home", "pickup", "delivery"];

const SPICE_VALUES: SpiceOptionId[] = ["regular", "spicy", "extra-spicy"];

function isOrderStep(value: unknown): value is OrderStep {
  return typeof value === "string" && STEP_VALUES.includes(value as OrderStep);
}

function isSpiceId(value: unknown): value is SpiceOptionId {
  return typeof value === "string" && SPICE_VALUES.includes(value as SpiceOptionId);
}

function lineKey(dishId: string, spiceId?: SpiceOptionId): string {
  return spiceId ? `${dishId}:${spiceId}` : dishId;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseGuest(value: unknown): OrderGuest | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const { name, phone, note } = value;
  if (typeof name !== "string" || typeof phone !== "string") {
    return undefined;
  }
  return {
    name,
    phone,
    ...(typeof note === "string" && note.length > 0 ? { note } : {}),
  };
}

function parseAddressLocation(value: unknown): AddressLocation | undefined {
  if (!isRecord(value)) return undefined;
  const { placeId, latitude, longitude } = value;
  if (typeof placeId !== "string" || !placeId || typeof latitude !== "number" || !Number.isFinite(latitude) || Math.abs(latitude) > 90 || typeof longitude !== "number" || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return undefined;
  return { placeId, latitude, longitude };
}

function parseLines(value: unknown): OrderLine[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const lines: OrderLine[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) {
      continue;
    }
    const { dishId, spiceId, unitPrice, quantity } = entry;
    if (
      typeof dishId !== "string" || !dishId ||
      typeof unitPrice !== "number" || !Number.isFinite(unitPrice) || unitPrice < 0 ||
      typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1 ||
      (spiceId !== undefined && !isSpiceId(spiceId))
    ) {
      continue;
    }
    lines.push({ dishId, spiceId, unitPrice, quantity });
  }
  return lines;
}

export function readOrderSession(): OrderSession {
  if (typeof window === "undefined") {
    return { step: "home" };
  }

  try {
    const raw = sessionStorage.getItem(ORDER_SESSION_KEY);
    if (!raw) {
      return { step: "home" };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isOrderStep(parsed.step)) {
      return { step: "home" };
    }

    return {
      step: parsed.step,
      orderType: parsed.step !== "home" ? parsed.step :
        parsed.orderType === "delivery" || parsed.orderType === "pickup" ? parsed.orderType : undefined,
      branchId: typeof parsed.branchId === "string" ? parsed.branchId : undefined,
      addressDraft: typeof parsed.addressDraft === "string" ? parsed.addressDraft : undefined,
      addressLocation: parseAddressLocation(parsed.addressLocation),
      lines: parseLines(parsed.lines),
      guest: parseGuest(parsed.guest),
      orderNumber: typeof parsed.orderNumber === "string" ? parsed.orderNumber : undefined,
    };
  } catch {
    return { step: "home" };
  }
}

export function writeOrderSession(session: OrderSession): void {
  if (typeof window === "undefined") {
    return;
  }

  const current = readOrderSession();
  let payload = { ...session, orderType: session.step === "home" ? session.orderType ?? current.orderType : session.step };
  if (!("addressLocation" in session) && session.addressDraft === current.addressDraft) {
    payload = { ...payload, addressLocation: current.addressLocation };
  }
  if (session.lines === undefined && current.lines?.length) {
    payload = { ...payload, lines: current.lines };
  }
  if (session.guest === undefined && current.guest) {
    payload = { ...payload, guest: current.guest };
  }
  if (session.orderNumber === undefined && current.orderNumber) {
    payload = { ...payload, orderNumber: current.orderNumber };
  }

  sessionStorage.setItem(ORDER_SESSION_KEY, JSON.stringify(payload));
  window.dispatchEvent(new Event(ORDER_SESSION_UPDATED_EVENT));
}

export function orderLineCount(lines: OrderLine[] | undefined): number {
  if (!lines?.length) {
    return 0;
  }
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function orderLineTotal(lines: OrderLine[] | undefined): number {
  if (!lines?.length) {
    return 0;
  }
  return lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
}

export function formatOrderEgp(amount: number): string {
  return `${amount} EGP`;
}

export function generateOrderNumber(): string {
  const digits = Math.floor(Math.random() * 9000) + 1000;
  return `MJ-${digits}`;
}

export function clearOrderSession(): void {
  if (typeof window === "undefined") {
    return;
  }

  sessionStorage.setItem(ORDER_SESSION_KEY, JSON.stringify({ step: "home" satisfies OrderStep }));
  window.dispatchEvent(new Event(ORDER_SESSION_UPDATED_EVENT));
}

/** Set a line's quantity; 0 or less removes the line. */
export function setOrderLineQuantity(dishId: string, spiceId: SpiceOptionId | undefined, quantity: number): void {
  const session = readOrderSession();
  const key = lineKey(dishId, spiceId);
  const lines = (session.lines ?? [])
    .map((line) => (lineKey(line.dishId, line.spiceId) === key ? { ...line, quantity } : line))
    .filter((line) => line.quantity > 0);
  writeOrderSession({ ...session, lines });
}

export function addOrderLine(input: {
  dishId: string;
  spiceId?: SpiceOptionId;
  unitPrice: number;
  /** How many to add; defaults to 1. */
  quantity?: number;
}): void {
  const session = readOrderSession();
  const lines = [...(session.lines ?? [])];
  const key = lineKey(input.dishId, input.spiceId);
  const index = lines.findIndex((line) => lineKey(line.dishId, line.spiceId) === key);
  const amount = Math.max(1, Math.floor(input.quantity ?? 1));

  if (index >= 0) {
    lines[index] = { ...lines[index], quantity: lines[index].quantity + amount };
  } else {
    lines.push({
      dishId: input.dishId,
      spiceId: input.spiceId,
      unitPrice: input.unitPrice,
      quantity: amount,
    });
  }

  writeOrderSession({ ...session, lines });
}
