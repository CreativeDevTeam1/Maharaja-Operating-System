"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { pick, type Text } from "../kitchen/_parts";

/* ------------------------------------------------------------------ */
/* POS-E9 shared parts: branch stock, item ingredients, holds, losses */
/* and counts. Demo data only, from the examples in the branch stock  */
/* loop design (docs/superpowers/specs/2026-11-11-branch-stock-loop). */
/* ------------------------------------------------------------------ */

export { pick };
export type { Text };

const L = (en: string, ar: string): Text => ({ en, ar });

/* ------------------------------ stock items ------------------------------ */

/** The factory's stock item types; a branch can use Raw, Consumable and Finished, never Prepared. */
export type StockType = "raw" | "finished" | "consumable" | "prepared";
export type StockUnit = "g" | "ml" | "pcs";
/** cost: the weighted average cost of one base unit (1 g, 1 ml or 1 piece), in EGP. */
export type StockItem = { id: string; name: Text; type: StockType; unit: StockUnit; cost: number };

export const STOCK_ITEMS: StockItem[] = [
  { id: "sku-chicken-mix", name: L("Chicken shawarma mix", "خلطة شاورما فراخ"), type: "finished", unit: "g", cost: 0.32 },
  { id: "sku-tomato", name: L("Tomato", "طماطم"), type: "raw", unit: "g", cost: 0.025 },
  { id: "sku-kofta-mix", name: L("Kofta mix", "خلطة كفتة"), type: "finished", unit: "g", cost: 0.4 },
  { id: "sku-tawook-mix", name: L("Shish tawook mix", "خلطة شيش طاووق"), type: "finished", unit: "g", cost: 0.3 },
  { id: "sku-rice", name: L("Basmati rice", "أرز بسمتي"), type: "raw", unit: "g", cost: 0.06 },
  { id: "sku-ice-cream", name: L("Vanilla ice cream", "آيس كريم فانيليا"), type: "finished", unit: "g", cost: 0.12 },
  { id: "sku-pepsi", name: L("Pepsi can", "علبة بيبسي"), type: "finished", unit: "pcs", cost: 9.5 },
  { id: "sku-napkins", name: L("Napkins box", "علبة مناديل"), type: "consumable", unit: "pcs", cost: 45 },
  { id: "sku-chopped-tomato", name: L("Chopped tomato", "طماطم مقطعة"), type: "prepared", unit: "g", cost: 0.03 },
];

/** The stock items a menu item can be linked to: everything but Prepared. */
export const LINKABLE_ITEMS = STOCK_ITEMS.filter((s) => s.type !== "prepared");
export const stockItem = (id: string) => STOCK_ITEMS.find((s) => s.id === id) as StockItem;

/* ------------------------------ menu recipes ----------------------------- */

/** A factory menu recipe: stock items and the quantity of each for one portion. */
export type Recipe = { id: string; name: Text; lines: { stockId: string; qty: number }[] };

export const RECIPES: Recipe[] = [
  {
    id: "rcp-shawarma",
    name: L("Chicken shawarma plate", "طبق شاورما فراخ"),
    lines: [
      { stockId: "sku-chicken-mix", qty: 150 },
      { stockId: "sku-tomato", qty: 50 },
    ],
  },
  {
    id: "rcp-mixed-grill",
    name: L("Mixed grill", "مشاوي مشكلة"),
    lines: [
      { stockId: "sku-kofta-mix", qty: 150 },
      { stockId: "sku-tawook-mix", qty: 150 },
      { stockId: "sku-tomato", qty: 50 },
      { stockId: "sku-rice", qty: 200 },
    ],
  },
];

export const recipe = (id: string) => RECIPES.find((r) => r.id === id) as Recipe;
export const cents = (n: number) => Math.round(n * 100) / 100;
export const lineCost = (stockId: string, qty: number) => cents(stockItem(stockId).cost * qty);
export const recipeCost = (r: Recipe) => cents(r.lines.reduce((s, l) => s + lineCost(l.stockId, l.qty), 0));

/* ------------------------------- menu items ------------------------------ */

/** POS-9.1: every menu item links its ingredients one way: a factory recipe, or one stock item and its quantity. */
export type Ingredients = { kind: "recipe"; recipeId: string } | { kind: "stock"; stockId: string; qty: number } | null;
/** active: on sale. An item can't be activated until its ingredients are linked. */
export type MenuItem = { id: string; name: Text; category: Text; ingredients: Ingredients; active: boolean };

const MAIN = L("Main dishes", "أطباق رئيسية");
export const MENU_ITEMS: MenuItem[] = [
  { id: "itm-shawarma", name: L("Chicken shawarma plate", "طبق شاورما فراخ"), category: MAIN, ingredients: { kind: "recipe", recipeId: "rcp-shawarma" }, active: true },
  { id: "itm-mixed-grill", name: L("Mixed grill", "مشاوي مشكلة"), category: MAIN, ingredients: null, active: false },
  { id: "itm-ice-cream", name: L("Ice cream", "آيس كريم"), category: L("Desserts", "حلويات"), ingredients: { kind: "stock", stockId: "sku-ice-cream", qty: 120 }, active: true },
  { id: "itm-pepsi", name: L("Pepsi", "بيبسي"), category: L("Drinks", "مشروبات"), ingredients: { kind: "stock", stockId: "sku-pepsi", qty: 1 }, active: true },
];

/* ------------------------------ branch stock ----------------------------- */

/** POS-9.2: what the branch can still use per stock item (on hand minus holds), in its base unit. */
export const AVAILABLE: Record<string, number> = {
  "sku-chicken-mix": 1050,
  "sku-tomato": 4250,
  "sku-ice-cream": 600,
  "sku-pepsi": 48,
};

/** POS-9.5: what the branch has per stock item (available plus what is on hold), in its base unit. */
export const ON_HAND: Record<string, number> = {
  "sku-chicken-mix": 1800,
  "sku-tomato": 4500,
  "sku-kofta-mix": 2000,
  "sku-tawook-mix": 1800,
  "sku-rice": 5000,
  "sku-ice-cream": 720,
  "sku-pepsi": 50,
  "sku-napkins": 6,
};

/** POS-9.2: what is held for orders in the kitchen (on hand minus available). */
export const onHold = (stockId: string) => (ON_HAND[stockId] ?? 0) - (AVAILABLE[stockId] ?? ON_HAND[stockId] ?? 0);
/** What the factory dispatched and the branch hasn't received yet (phase 1, E11). */
export const IN_TRANSIT: Record<string, number> = { "sku-rice": 10000, "sku-napkins": 4 };

/* ---------------------------- movement history ---------------------------- */

/** POS-9.2: what changed the stock on hand. A hold doesn't: it only moves stock from available to on hold. */
export const MOVEMENT_KINDS = ["receipt", "consumed", "orderWaste", "spoilage", "count"] as const;
export type MovementKind = (typeof MOVEMENT_KINDS)[number];
/** qty is signed: in is positive, out is negative. ref is the request, order or count it came from. */
export type Movement = { id: string; stockId: string; kind: MovementKind; qty: number; ref: string; byName: string; atUtc: string };

const daysAgoAt = (days: number, time: string) => {
  const d = new Date(Date.now() - days * 86_400_000);
  const [h, m] = time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};
/** Today's movements are minutes ago, so they never show a time still to come. */
const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
/** POS-9.2: demo movements; each item's movements add up to its on hand, and the losses match the losses view. */
export const MOVEMENTS: Movement[] = [
  { id: "m1", stockId: "sku-tomato", kind: "receipt", qty: 5000, ref: "R-1021", byName: "Mona Kamal", atUtc: daysAgoAt(2, "10:30") },
  { id: "m2", stockId: "sku-tomato", kind: "consumed", qty: -100, ref: "1027", byName: "Ahmed Samir", atUtc: daysAgoAt(1, "19:05") },
  { id: "m3", stockId: "sku-tomato", kind: "orderWaste", qty: -50, ref: "1030", byName: "Mona Kamal", atUtc: minsAgo(180) },
  { id: "m4", stockId: "sku-tomato", kind: "spoilage", qty: -200, ref: "", byName: "Mona Kamal", atUtc: minsAgo(90) },
  { id: "m5", stockId: "sku-tomato", kind: "count", qty: -150, ref: "", byName: "Mona Kamal", atUtc: minsAgo(60) },
  { id: "m6", stockId: "sku-chicken-mix", kind: "receipt", qty: 2100, ref: "R-1021", byName: "Mona Kamal", atUtc: daysAgoAt(2, "10:30") },
  { id: "m7", stockId: "sku-chicken-mix", kind: "consumed", qty: -150, ref: "1027", byName: "Ahmed Samir", atUtc: daysAgoAt(1, "19:05") },
  { id: "m8", stockId: "sku-chicken-mix", kind: "orderWaste", qty: -150, ref: "1030", byName: "Mona Kamal", atUtc: minsAgo(180) },
  { id: "m9", stockId: "sku-kofta-mix", kind: "receipt", qty: 2300, ref: "R-1017", byName: "Mona Kamal", atUtc: daysAgoAt(6, "10:00") },
  { id: "m10", stockId: "sku-kofta-mix", kind: "orderWaste", qty: -300, ref: "1002", byName: "Mona Kamal", atUtc: daysAgoAt(4, "20:30") },
  { id: "m11", stockId: "sku-tawook-mix", kind: "receipt", qty: 1800, ref: "R-1017", byName: "Mona Kamal", atUtc: daysAgoAt(6, "10:00") },
  { id: "m12", stockId: "sku-rice", kind: "receipt", qty: 5400, ref: "R-1009", byName: "Mona Kamal", atUtc: daysAgoAt(14, "09:45") },
  { id: "m13", stockId: "sku-rice", kind: "count", qty: -400, ref: "", byName: "Mona Kamal", atUtc: daysAgoAt(9, "16:00") },
  { id: "m14", stockId: "sku-ice-cream", kind: "receipt", qty: 1200, ref: "R-1009", byName: "Mona Kamal", atUtc: daysAgoAt(14, "09:45") },
  { id: "m15", stockId: "sku-ice-cream", kind: "spoilage", qty: -480, ref: "", byName: "Mona Kamal", atUtc: daysAgoAt(12, "18:20") },
  { id: "m16", stockId: "sku-pepsi", kind: "receipt", qty: 52, ref: "R-1017", byName: "Mona Kamal", atUtc: daysAgoAt(6, "10:00") },
  { id: "m17", stockId: "sku-pepsi", kind: "spoilage", qty: -2, ref: "", byName: "Mona Kamal", atUtc: minsAgo(140) },
  { id: "m18", stockId: "sku-napkins", kind: "receipt", qty: 6, ref: "R-1017", byName: "Mona Kamal", atUtc: daysAgoAt(6, "10:00") },
];

/* ---------------------------- spoilage / expiry --------------------------- */

/** POS-9.5: the reasons stock is recorded as a loss between counts. */
export const SPOIL_REASONS = ["spoiled", "expired", "broken", "other"] as const;
export type SpoilReason = (typeof SPOIL_REASONS)[number];
/**
 * One spoilage entry; it leaves the stock, at cost, once a manager approves it. A wrong entry is rejected
 * instead, and nothing leaves the stock. decision is null while it waits for the manager.
 */
export type Spoilage = { id: string; stockId: string; qty: number; reason: SpoilReason; note: Text | null; byName: string; atUtc: string; decision: { by: string; approved: boolean } | null };

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
/** POS-9.5: two entries already approved (they show in the movements and the losses) and one waiting for the manager. */
export const SPOILAGE: Spoilage[] = [
  { id: "sp2", stockId: "sku-ice-cream", qty: 240, reason: "expired", note: null, byName: "Ahmed Samir", atUtc: minutesAgo(25), decision: null },
  { id: "sp3", stockId: "sku-tomato", qty: 200, reason: "spoiled", note: null, byName: "Mona Kamal", atUtc: minutesAgo(90), decision: { by: "Mona Kamal", approved: true } },
  { id: "sp1", stockId: "sku-pepsi", qty: 2, reason: "broken", note: L("Dropped while stocking the fridge", "وقعت أثناء ترتيب الثلاجة"), byName: "Mona Kamal", atUtc: minutesAgo(140), decision: { by: "Mona Kamal", approved: true } },
];

/* ------------------------------- stock counts ------------------------------ */

/** POS-9.6: a difference up to this % is accepted by the branch manager; beyond it the GM has to approve. */
export const COUNT_THRESHOLD_PCT = 2;
/** POS-9.6: what the staff counted in the demo session; tomato is over the threshold, the rest within it. */
export const DEMO_COUNTED: Record<string, number> = {
  "sku-chicken-mix": 1780,
  "sku-tomato": 4350,
  "sku-kofta-mix": 1980,
  "sku-tawook-mix": 1800,
  "sku-rice": 5000,
  "sku-ice-cream": 710,
  "sku-pepsi": 50,
  "sku-napkins": 6,
};
/** The difference % against the expected quantity, one decimal. */
export const diffPct = (expected: number, counted: number) => (expected ? Math.round(((counted - expected) / expected) * 1000) / 10 : 0);

/* -------------------------------- losses --------------------------------- */

/** POS-9.6 loss view: where a loss came from. */
export const LOSS_SOURCES = ["orders", "spoilage", "counts"] as const;
export type LossSource = (typeof LOSS_SOURCES)[number];
/** One loss, in the stock item's base unit. */
export type Loss = { source: LossSource; stockId: string; qty: number; daysAgo: number };
/** POS-9.6: demo losses over the last month, from the examples in the design. */
export const LOSSES: Loss[] = [
  // a cooked plate that wasn't served (phase 3, cancel after cooking)
  { source: "orders", stockId: "sku-chicken-mix", qty: 150, daysAgo: 0 },
  { source: "orders", stockId: "sku-tomato", qty: 50, daysAgo: 0 },
  { source: "orders", stockId: "sku-kofta-mix", qty: 300, daysAgo: 4 },
  { source: "spoilage", stockId: "sku-tomato", qty: 200, daysAgo: 0 },
  { source: "spoilage", stockId: "sku-pepsi", qty: 2, daysAgo: 0 },
  { source: "spoilage", stockId: "sku-ice-cream", qty: 480, daysAgo: 12 },
  { source: "counts", stockId: "sku-tomato", qty: 150, daysAgo: 0 },
  { source: "counts", stockId: "sku-rice", qty: 400, daysAgo: 9 },
];

/** What one portion of a menu item takes from stock, per stock item. */
export function portionNeeds(item: MenuItem): { stockId: string; qty: number }[] {
  const ing = item.ingredients;
  if (!ing) return [];
  return ing.kind === "recipe" ? recipe(ing.recipeId).lines : [{ stockId: ing.stockId, qty: ing.qty }];
}
export const menuItem = (id: string) => MENU_ITEMS.find((i) => i.id === id) as MenuItem;

/** POS-9.2: the stock items an order is short of, with what it needs and what is available. */
export function shortages(lines: { itemId: string; qty: number }[]) {
  const need = new Map<string, number>();
  for (const line of lines) for (const n of portionNeeds(menuItem(line.itemId))) need.set(n.stockId, (need.get(n.stockId) ?? 0) + n.qty * line.qty);
  return [...need].filter(([id, qty]) => qty > (AVAILABLE[id] ?? 0)).map(([stockId, qty]) => ({ stockId, need: qty, available: AVAILABLE[stockId] ?? 0 }));
}

/* --------------------------------- orders -------------------------------- */

export type OrderLine = { id: string; itemId: string; qty: number };
export type SentOrder = { number: string; table: string | null; sentAt: string; lines: OrderLine[] };

const at = (daysAgo: number, time: string) => {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  const [h, m] = time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

/** POS-9.2: two orders waiting to be sent: the first is short of stock, the second goes through. */
export const TO_SEND: SentOrder[] = [
  { number: "1043", table: "4", sentAt: "", lines: [{ id: "a1", itemId: "itm-shawarma", qty: 8 }, { id: "a2", itemId: "itm-ice-cream", qty: 6 }] },
  { number: "1044", table: "6", sentAt: "", lines: [{ id: "b1", itemId: "itm-shawarma", qty: 3 }, { id: "b2", itemId: "itm-pepsi", qty: 2 }] },
];

/** POS-9.2: orders already in the kitchen, waiting to be served; the first two were left open since yesterday. */
export const IN_KITCHEN: SentOrder[] = [
  { number: "1031", table: "9", sentAt: at(1, "21:40"), lines: [{ id: "c1", itemId: "itm-shawarma", qty: 2 }] },
  { number: "1029", table: null, sentAt: at(1, "20:15"), lines: [{ id: "d1", itemId: "itm-ice-cream", qty: 1 }] },
  { number: "1044", table: "6", sentAt: at(0, "12:40"), lines: [{ id: "b1", itemId: "itm-shawarma", qty: 3 }, { id: "b2", itemId: "itm-pepsi", qty: 2 }] },
];

/** A hold left open longer than this shows on the open holds list for the manager to resolve. */
export const OPEN_HOLD_HOURS = 12;
/** The orders in the kitchen past that limit, worked out once when the demo loads, like their sent times. */
export const OLD_ORDERS = IN_KITCHEN.filter((o) => Date.now() - Date.parse(o.sentAt) > OPEN_HOLD_HOURS * 3_600_000);

/**
 * The lines served in this demo, shared by the counter and the open holds screens so a line served on
 * one is no longer held on the other. A page reload starts it over.
 */
const served = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
export function serveLines(ids: string[]) {
  ids.forEach((id) => served.add(id));
  version += 1;
  listeners.forEach((l) => l());
}
/** Re-renders a screen when a line is served; returns whether a line is served. */
export function useServed() {
  React.useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => version,
  );
  return (id: string) => served.has(id);
}

/** "150 g" / "150 جم": the short unit, from the stock item, never a fixed "g". */
export function useQty() {
  const { t } = usePosTranslation();
  return (qty: number, unit: StockUnit) => `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(qty)} ${t(`stock.unit.${unit}`)}`;
}

/* --------------------------------- states --------------------------------- */

export type ScreenState = "ready" | "loading" | "empty" | "error" | "denied" | "readonly";
const STATES: ScreenState[] = ["loading", "empty", "error", "denied", "readonly"];

/** The design's states, opened from the hub with ?state= so the client can see each one. */
export function useScreenState(): ScreenState {
  const raw = useSearchParams().get("state");
  return STATES.find((s) => s === raw) ?? "ready";
}

/** Loading, error and no-permission look the same on every E9 screen; empty is the screen's own. */
export function StateView({ state, errorTitle, loading, onRetry }: { state: "loading" | "error" | "denied"; errorTitle: string; loading?: React.ReactNode; onRetry?: () => void }) {
  const { t } = usePosTranslation();
  const router = useRouter();
  const pathname = usePathname();
  if (state === "loading")
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t("state.loadingLabel")}>
        {loading ?? <Skeleton className="h-64 w-full rounded-xl" />}
      </div>
    );
  if (state === "error") return <ErrorState className="rounded-xl border bg-card p-10" title={errorTitle} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={onRetry ?? (() => router.replace(pathname))} />;
  return <EmptyState className="rounded-xl border bg-card p-10" icon={Lock} title={t("state.deniedTitle")} description={t("stock.deniedDesc")} />;
}
