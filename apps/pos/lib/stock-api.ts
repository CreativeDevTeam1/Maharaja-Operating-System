import { ApiError } from "@maharaja/api/errors";
import { BrowserSessionStorage } from "@maharaja/auth";
import { menuApi, type StockClassification, type StockItem } from "./menu-api";

/**
 * POS-E9 (POS-E9-FE): menu items made from the branch's stock.
 *
 * DRAFT CONTRACT. The E9 back end (POS-E9-BE) does not exist yet; these shapes and routes follow the
 * other POS endpoints (camelCase fields, `...Utc` times, money as numbers, quantities in the stock
 * item's base unit) and the branch stock loop spec (2026-11-11, phases 2 and 4). They are to be
 * confirmed with the back end. The screens only talk to this file, so a change here is a change in
 * one place. Until then the answers come from the mock at the bottom, built on the real stock items
 * (`GET /pos/stock-items`), so names and units are the factory's.
 *
 * Rules the server enforces, and the error code the screens read. They answer 422 with `details`:
 * the shared API client keeps `details` on a 422 but drops them on a 409 (ConflictError), and the
 * screens need them (the short items, the quantity on hand).
 * - an item can't be saved or activated without ingredients: ITEM_NEEDS_INGREDIENTS
 * - an order isn't sent when stock isn't enough, nothing of it: NOT_ENOUGH_STOCK, `details.shortages`
 * - spoilage can't be more than what's on hand: MORE_THAN_ON_HAND, `details.onHand`
 * - a count can't finish with an item not counted: COUNT_NOT_COMPLETE, `details.missing`
 */

/* --------------------------------- types --------------------------------- */

/** A stock item's names and unit, as every E9 answer carries them, so no screen needs a second call. */
export type SkuRef = { skuId: string; code: string; nameEn: string; nameAr: string; classification: StockClassification; unitCode: string; unitNameEn: string; unitNameAr: string };

/** POS-9.1: a menu item's ingredients: a factory menu recipe, or one stock item and its quantity per portion. */
export type Ingredients = { kind: "Recipe"; recipeId: string } | { kind: "Sku"; skuId: string; qtyPerPortion: number };

/** POS-9.1: a factory recipe marked as a menu recipe. Read only in the POS; cost = Σ qty × the item's WAC. */
export type MenuRecipe = { id: string; nameEn: string; nameAr: string; lines: (SkuRef & { qtyPerPortion: number; cost: number })[]; cost: number };

/** POS-9.2: one stock item an order is short of. */
export type Shortage = SkuRef & { needed: number; available: number };

/** POS-9.2: the branch's stock of one item. available = onHand − onHold. */
export type StockBalance = SkuRef & { onHand: number; onHold: number; available: number; inTransit: number };

/** POS-9.2: what changed the stock on hand. A hold doesn't: it only moves stock from available to on hold. */
export type MovementKind = "Receipt" | "Consumed" | "OrderWaste" | "Spoilage" | "CountDifference";
/** qty is signed (in > 0, out < 0); reference is the request or order number it came from. */
export type StockMovement = { id: string; skuId: string; kind: MovementKind; qty: number; balanceAfter: number; reference: string | null; byName: string; atUtc: string };

/** POS-9.2: an order line sent to the kitchen and what it holds. */
export type SentLine = { lineId: string; itemNameEn: string; itemNameAr: string; qty: number; served: boolean; held: (SkuRef & { qty: number })[] };
export type SentOrder = { orderId: string; orderNumber: string; table: string | null; sentAtUtc: string; lines: SentLine[] };

/** POS-9.5 */
export type SpoilReason = "Spoiled" | "Expired" | "Broken" | "Other";
export type SpoilageStatus = "Pending" | "Approved" | "Rejected";
export type SpoilageEntry = SkuRef & {
  id: string;
  qty: number;
  reason: SpoilReason;
  note: string | null;
  /** At the item's WAC when it was recorded. */
  cost: number;
  byName: string;
  atUtc: string;
  status: SpoilageStatus;
  decidedBy: string | null;
  decidedAtUtc: string | null;
};

/** POS-9.6 */
export type CountScope = "Full" | "Spot";
/**
 * Match: no difference. WithinLimit: waits for the branch manager. Approved: booked.
 * WaitingHeadOffice: beyond the threshold, the GM was alerted. HeadOfficeApproved: booked.
 */
export type CountLineStatus = "Match" | "WithinLimit" | "Approved" | "WaitingHeadOffice" | "HeadOfficeApproved";
export type CountLine = SkuRef & {
  /** Frozen when the count started. */
  expected: number;
  counted: number | null;
  difference: number;
  differencePercent: number;
  /** At the item's WAC; negative is a shortage. */
  differenceValue: number;
  status: CountLineStatus;
};
export type CountSession = { id: string; scope: CountScope; startedAtUtc: string; finishedAtUtc: string | null; thresholdPercent: number; lines: CountLine[]; totalValue: number };

/** POS-9.6 */
export type LossSource = "OrderWaste" | "Spoilage" | "CountDifference";
export type LossRow = SkuRef & { source: LossSource; qty: number; cost: number };
export type LossPeriod = "Today" | "Last7Days" | "Last30Days";

/* -------------------------------- mock data ------------------------------- */

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const cents = (n: number) => Math.round(n * 100) / 100;
/** The mock answers copies, as a server would: a screen never holds the mock's own objects. */
const copy = <T,>(x: T): T => structuredClone(x);
/** Who did it, as the server will stamp it from the signed-in user. */
const me = () => new BrowserSessionStorage().read()?.user?.name ?? "";

/** The mock's WAC per base unit (1 g, 1 ml, 1 piece) until the server sends the real one. */
const WAC: Record<StockClassification, number> = { Raw: 0.03, Finished: 0.25, Consumable: 0.05, Both: 0.03, Prepared: 0.04 };

const ref = (s: StockItem): SkuRef => ({ skuId: s.id, code: s.code, nameEn: s.nameEn, nameAr: s.nameAr, classification: s.classification, unitCode: s.unitCode, unitNameEn: s.unitNameEn, unitNameAr: s.unitNameAr });

type Mock = {
  skus: StockItem[];
  ingredients: Map<string, Ingredients>;
  recipes: MenuRecipe[];
  onHand: Map<string, number>;
  inTransit: Map<string, number>;
  movements: StockMovement[];
  sent: SentOrder[];
  spoilage: SpoilageEntry[];
  count: CountSession | null;
};
let mock: Promise<Mock> | null = null;

/** Built once from the real stock items: the ones a branch can stock (never Prepared), active only. */
function data(): Promise<Mock> {
  if (mock) return mock;
  mock = menuApi.listStockItems().then((all) => {
    const skus = all.filter((s) => s.isActive && s.classification !== "Prepared");
    // recipes and orders are made of food, never of a consumable like a disinfectant
    const food = skus.filter((s) => s.classification !== "Consumable");
    const pick = (i: number) => food[i % Math.max(food.length, 1)];
    const line = (s: StockItem, qty: number) => ({ ...ref(s), qtyPerPortion: qty, cost: cents(qty * WAC[s.classification]) });
    // a recipe is named after its main stock item, so the demo never reads "shawarma" made of soup
    const recipe = (id: string, lines: ReturnType<typeof line>[]): MenuRecipe => ({ id, nameEn: `${lines[0].nameEn} plate`, nameAr: `طبق ${lines[0].nameAr}`, lines, cost: cents(lines.reduce((t, l) => t + l.cost, 0)) });
    const recipes = food.length >= 4 ? [recipe("rcp-1", [line(pick(1), 150), line(pick(2), 150), line(pick(3), 50)]), recipe("rcp-2", [line(pick(0), 150), line(pick(3), 50)])] : [];
    const onHand = new Map(skus.map((s, i) => [s.id, 1000 + ((i * 370) % 4000)]));
    const inTransit = new Map(skus.slice(0, 2).map((s) => [s.id, 5000]));
    // every item starts with one receipt that adds up to its on hand
    const movements: StockMovement[] = skus.map((s, i) => ({ id: `mv-${i}`, skuId: s.id, kind: "Receipt", qty: onHand.get(s.id)!, balanceAfter: onHand.get(s.id)!, reference: `R-10${20 + (i % 5)}`, byName: me(), atUtc: minutesAgo(2 * 24 * 60) }));
    const held = (s: StockItem, qty: number) => ({ ...ref(s), qty });
    const dish = (s: StockItem) => ({ itemNameEn: s.nameEn, itemNameAr: s.nameAr });
    const sent: SentOrder[] = food.length >= 3
      ? [
          { orderId: "ord-1031", orderNumber: "1031", table: "9", sentAtUtc: minutesAgo(15 * 60), lines: [{ lineId: "l-1", ...dish(pick(0)), qty: 2, served: false, held: [held(pick(0), 300)] }] },
          { orderId: "ord-1044", orderNumber: "1044", table: "6", sentAtUtc: minutesAgo(40), lines: [{ lineId: "l-2", ...dish(pick(0)), qty: 1, served: false, held: [held(pick(0), 150)] }, { lineId: "l-3", ...dish(pick(1)), qty: 1, served: false, held: [held(pick(1), 150)] }] },
        ]
      : [];
    return { skus, ingredients: new Map(), recipes, onHand, inTransit, movements, sent, spoilage: [], count: null };
  });
  // a failed load isn't kept: the next call tries again, as the screens' Retry expects
  mock.catch(() => {
    mock = null;
  });
  return mock;
}

/** What is held for lines still in the kitchen, per stock item. */
function holds(m: Mock) {
  const h = new Map<string, number>();
  for (const o of m.sent) for (const l of o.lines) if (!l.served) for (const x of l.held) h.set(x.skuId, (h.get(x.skuId) ?? 0) + x.qty);
  return h;
}

function move(m: Mock, skuId: string, kind: MovementKind, qty: number, reference: string | null) {
  const after = (m.onHand.get(skuId) ?? 0) + qty;
  m.onHand.set(skuId, after);
  m.movements.unshift({ id: `mv-${Date.now()}-${m.movements.length}`, skuId, kind, qty, balanceAfter: after, reference, byName: me(), atUtc: new Date().toISOString() });
}

function sku(m: Mock, skuId: string) {
  const s = m.skus.find((x) => x.id === skuId);
  if (!s) throw new ApiError("That stock item doesn't exist.", 404, "NOT_FOUND");
  return s;
}

function countLine(threshold: number, l: CountLine, approved: { manager: boolean; headOffice: boolean }): CountLine {
  if (l.counted === null) return l;
  const difference = l.counted - l.expected;
  const differencePercent = l.expected ? Math.round((difference / l.expected) * 1000) / 10 : 0;
  const over = Math.abs(differencePercent) > threshold;
  const status: CountLineStatus = difference === 0 ? "Match" : over ? (approved.headOffice ? "HeadOfficeApproved" : "WaitingHeadOffice") : approved.manager ? "Approved" : "WithinLimit";
  return { ...l, difference, differencePercent, status };
}

/* ---------------------------------- api ---------------------------------- */

export const stockApi = {
  /* ------------------------------ POS-9.1 ------------------------------ */

  /** Real: GET /pos/menu/recipes (factory recipes marked as menu recipes, with lines and cost) */
  listMenuRecipes: async (): Promise<MenuRecipe[]> => {
    await wait();
    return copy((await data()).recipes);
  },
  /** The stock items an item can be linked to: never Prepared. Real: GET /pos/stock-items (filtered by the server) */
  listLinkableSkus: async (): Promise<SkuRef[]> => {
    await wait();
    return (await data()).skus.map(ref);
  },
  /**
   * Every item's ingredients, by item id; an item missing here needs ingredients.
   * Real: proposed as one more field on the menu item (`MenuItem.ingredients`) from GET /pos/menu/items.
   */
  listIngredients: async (): Promise<Record<string, Ingredients>> => {
    await wait();
    return copy(Object.fromEntries((await data()).ingredients));
  },
  /** Real: PUT /pos/menu/items/{id}/ingredients */
  setIngredients: async (itemId: string, ingredients: Ingredients): Promise<Ingredients> => {
    await wait();
    const m = await data();
    if (ingredients.kind === "Recipe" && !m.recipes.some((r) => r.id === ingredients.recipeId)) throw new ApiError("That recipe doesn't exist.", 404, "NOT_FOUND");
    if (ingredients.kind === "Sku") {
      sku(m, ingredients.skuId);
      if (!(ingredients.qtyPerPortion > 0)) throw new ApiError("The quantity must be above zero.", 400, "VALIDATION");
    }
    m.ingredients.set(itemId, copy(ingredients));
    return copy(ingredients);
  },

  /* ------------------------------ POS-9.2 ------------------------------ */

  /** Real: GET /pos/stock (phase 1 already returns onHand and inTransit; E9 adds onHold and available) */
  listBalances: async (): Promise<StockBalance[]> => {
    await wait();
    const m = await data();
    const h = holds(m);
    return m.skus.map((s) => {
      const onHand = m.onHand.get(s.id) ?? 0;
      const onHold = h.get(s.id) ?? 0;
      return { ...ref(s), onHand, onHold, available: onHand - onHold, inTransit: m.inTransit.get(s.id) ?? 0 };
    });
  },
  /** Newest first. Real: GET /pos/stock/{skuId}/movements */
  listMovements: async (skuId: string): Promise<StockMovement[]> => {
    await wait();
    return copy((await data()).movements.filter((x) => x.skuId === skuId));
  },
  /** Orders with lines still in the kitchen, oldest first. Real: GET /pos/stock/in-kitchen */
  listInKitchen: async (): Promise<SentOrder[]> => {
    await wait();
    return copy((await data()).sent.filter((o) => o.lines.some((l) => !l.served)));
  },
  /** Holds still open after this many hours (12): nothing resolves them on its own. Real: GET /pos/stock/holds/open?olderThanHours=12 */
  listOpenHolds: async (olderThanHours = 12): Promise<SentOrder[]> => {
    await wait();
    const limit = Date.now() - olderThanHours * 3_600_000;
    return copy((await data()).sent.filter((o) => Date.parse(o.sentAtUtc) < limit).map((o) => ({ ...o, lines: o.lines.filter((l) => !l.served) })).filter((o) => o.lines.length > 0));
  },
  /** Served uses up what the lines held. Real: POST /pos/orders/{orderId}/serve { lineIds } (all lines when lineIds is empty) */
  serve: async (orderId: string, lineIds: string[] = []): Promise<SentOrder> => {
    await wait(500);
    const m = await data();
    const order = m.sent.find((o) => o.orderId === orderId);
    if (!order) throw new ApiError("That order isn't in the kitchen.", 404, "NOT_FOUND");
    for (const l of order.lines) {
      if (l.served || (lineIds.length && !lineIds.includes(l.lineId))) continue;
      l.served = true;
      for (const x of l.held) move(m, x.skuId, "Consumed", -x.qty, order.orderNumber);
    }
    return copy(order);
  },
  /**
   * The send check the order screen gets from the server today's send call. Kept here only so the
   * mock can show the refusal: NOT_ENOUGH_STOCK with `details.shortages: Shortage[]`.
   * Real: the existing sends (POST /pos/orders, POST /pos/orders/{id}/lines) answer 422 NOT_ENOUGH_STOCK.
   */
  checkSend: async (needs: { skuId: string; qty: number }[]): Promise<void> => {
    const m = await data();
    const h = holds(m);
    const total = new Map<string, number>();
    for (const n of needs) total.set(n.skuId, (total.get(n.skuId) ?? 0) + n.qty);
    const shortages: Shortage[] = [...total]
      .map(([skuId, needed]) => ({ ...ref(sku(m, skuId)), needed, available: (m.onHand.get(skuId) ?? 0) - (h.get(skuId) ?? 0) }))
      .filter((s) => s.needed > s.available);
    if (shortages.length) throw new ApiError("This order cannot be sent: not enough stock.", 422, "NOT_ENOUGH_STOCK", { shortages });
  },

  /* ------------------------------ POS-9.5 ------------------------------ */

  /** Newest first. Real: GET /pos/stock/spoilage */
  listSpoilage: async (): Promise<SpoilageEntry[]> => {
    await wait();
    return copy((await data()).spoilage);
  },
  /** Recorded as Pending; nothing leaves the stock until a manager approves. Real: POST /pos/stock/spoilage */
  recordSpoilage: async (input: { skuId: string; qty: number; reason: SpoilReason; note: string | null }): Promise<SpoilageEntry> => {
    await wait();
    const m = await data();
    const s = sku(m, input.skuId);
    const onHand = m.onHand.get(s.id) ?? 0;
    if (input.qty > onHand) throw new ApiError("That's more than the stock has.", 422, "MORE_THAN_ON_HAND", { onHand });
    const entry: SpoilageEntry = { ...ref(s), id: `sp-${Date.now()}`, qty: input.qty, reason: input.reason, note: input.note, cost: cents(input.qty * WAC[s.classification]), byName: me(), atUtc: new Date().toISOString(), status: "Pending", decidedBy: null, decidedAtUtc: null };
    m.spoilage.unshift(entry);
    return copy(entry);
  },
  /** approve: the quantity leaves the stock at cost. Real: POST /pos/stock/spoilage/{id}/approve or /reject */
  decideSpoilage: async (id: string, approve: boolean): Promise<SpoilageEntry> => {
    await wait();
    const m = await data();
    const entry = m.spoilage.find((e) => e.id === id);
    if (!entry) throw new ApiError("That entry doesn't exist.", 404, "NOT_FOUND");
    if (entry.status !== "Pending") return copy(entry);
    if (approve) {
      const onHand = m.onHand.get(entry.skuId) ?? 0;
      if (entry.qty > onHand) throw new ApiError("That's more than the stock has.", 422, "MORE_THAN_ON_HAND", { onHand });
      move(m, entry.skuId, "Spoilage", -entry.qty, null);
    }
    Object.assign(entry, { status: approve ? "Approved" : "Rejected", decidedBy: me(), decidedAtUtc: new Date().toISOString() });
    return copy(entry);
  },

  /* ------------------------------ POS-9.6 ------------------------------ */

  /** The count in progress, or null. Real: GET /pos/stock/counts/current */
  getCurrentCount: async (): Promise<CountSession | null> => {
    await wait();
    return copy((await data()).count);
  },
  /** Freezes the expected quantity of each item now. Real: POST /pos/stock/counts { scope, skuIds } */
  startCount: async (scope: CountScope, skuIds: string[] = []): Promise<CountSession> => {
    await wait();
    const m = await data();
    const items = scope === "Full" ? m.skus.filter((s) => (m.onHand.get(s.id) ?? 0) > 0) : skuIds.map((id) => sku(m, id));
    if (items.length === 0) throw new ApiError("Choose at least one item.", 400, "VALIDATION");
    m.count = {
      id: `cnt-${Date.now()}`,
      scope,
      startedAtUtc: new Date().toISOString(),
      finishedAtUtc: null,
      thresholdPercent: 2,
      lines: items.map((s) => ({ ...ref(s), expected: m.onHand.get(s.id) ?? 0, counted: null, difference: 0, differencePercent: 0, differenceValue: 0, status: "Match" })),
      totalValue: 0,
    };
    return copy(m.count);
  },
  /** Every item must be counted. Real: POST /pos/stock/counts/{id}/finish { lines: [{ skuId, counted }] } */
  finishCount: async (id: string, counted: Record<string, number>): Promise<CountSession> => {
    await wait();
    const m = await data();
    const c = m.count;
    if (!c || c.id !== id) throw new ApiError("That count isn't open.", 404, "NOT_FOUND");
    const missing = c.lines.filter((l) => !(l.skuId in counted)).map((l) => l.skuId);
    if (missing.length) throw new ApiError("Every item has to be counted.", 400, "COUNT_NOT_COMPLETE", { missing });
    c.lines = c.lines.map((l) => {
      const next = countLine(c.thresholdPercent, { ...l, counted: counted[l.skuId] }, { manager: false, headOffice: false });
      return { ...next, differenceValue: cents(next.difference * WAC[l.classification]) };
    });
    c.totalValue = cents(c.lines.reduce((t, l) => t + l.differenceValue, 0));
    c.finishedAtUtc = new Date().toISOString();
    return copy(c);
  },
  /**
   * The branch manager approves every difference within the threshold; they're booked and the stock
   * matches the count. Bigger ones wait for head office (approved in the factory app).
   * Real: POST /pos/stock/counts/{id}/approve
   */
  approveCount: async (id: string): Promise<CountSession> => {
    await wait();
    const m = await data();
    const c = m.count;
    if (!c || c.id !== id) throw new ApiError("That count isn't open.", 404, "NOT_FOUND");
    c.lines = c.lines.map((l) => {
      if (l.status !== "WithinLimit") return l;
      move(m, l.skuId, "CountDifference", l.difference, null);
      return { ...l, status: "Approved" };
    });
    return copy(c);
  },

  /** Real: GET /pos/stock/losses?period=Today|Last7Days|Last30Days */
  listLosses: async (period: LossPeriod): Promise<LossRow[]> => {
    await wait();
    const m = await data();
    const days = { Today: 1, Last7Days: 7, Last30Days: 30 }[period];
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));
    const sum = new Map<string, LossRow>();
    for (const x of m.movements) {
      if (x.qty >= 0 || Date.parse(x.atUtc) < since.getTime()) continue;
      const source: LossSource | null = x.kind === "OrderWaste" ? "OrderWaste" : x.kind === "Spoilage" ? "Spoilage" : x.kind === "CountDifference" ? "CountDifference" : null;
      if (!source) continue;
      const s = sku(m, x.skuId);
      const key = `${source}:${s.id}`;
      const row = sum.get(key) ?? { ...ref(s), source, qty: 0, cost: 0 };
      row.qty += -x.qty;
      row.cost = cents(row.qty * WAC[s.classification]);
      sum.set(key, row);
    }
    return [...sum.values()];
  },
};

/**
 * Proposed permissions (back end `pos_*` code -> screen code in permissions.ts):
 * pos_stock.read -> stock.read (branch stock, movements, open holds, losses; phase 1 already has it)
 * pos_menu.manage -> menu.manage (the Ingredients tab, as the rest of the item card)
 * pos_orders.create -> order.create (Served at the counter, as sending is)
 * pos_stock.spoilage -> stock.spoilage (record spoilage)
 * pos_stock.spoilage.approve -> stock.spoilage.approve (approve or reject it)
 * pos_stock.count -> stock.count (start a count and enter quantities)
 * pos_stock.count.approve -> stock.count.approve (approve the differences within the threshold)
 * Head office approves bigger count differences in the factory app, not in the POS.
 */
