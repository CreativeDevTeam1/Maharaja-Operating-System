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
export type MenuItem = { id: string; name: Text; category: Text; ingredients: Ingredients };

const MAIN = L("Main dishes", "أطباق رئيسية");
export const MENU_ITEMS: MenuItem[] = [
  { id: "itm-shawarma", name: L("Chicken shawarma plate", "طبق شاورما فراخ"), category: MAIN, ingredients: { kind: "recipe", recipeId: "rcp-shawarma" } },
  { id: "itm-mixed-grill", name: L("Mixed grill", "مشاوي مشكلة"), category: MAIN, ingredients: null },
  { id: "itm-ice-cream", name: L("Ice cream", "آيس كريم"), category: L("Desserts", "حلويات"), ingredients: { kind: "stock", stockId: "sku-ice-cream", qty: 120 } },
  { id: "itm-pepsi", name: L("Pepsi", "بيبسي"), category: L("Drinks", "مشروبات"), ingredients: { kind: "stock", stockId: "sku-pepsi", qty: 1 } },
];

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
export function StateView({ state, errorTitle, loading }: { state: "loading" | "error" | "denied"; errorTitle: string; loading?: React.ReactNode }) {
  const { t } = usePosTranslation();
  const router = useRouter();
  const pathname = usePathname();
  if (state === "loading")
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t("state.loadingLabel")}>
        {loading ?? <Skeleton className="h-64 w-full rounded-xl" />}
      </div>
    );
  if (state === "error") return <ErrorState className="rounded-xl border bg-card p-10" title={errorTitle} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={() => router.replace(pathname)} />;
  return <EmptyState className="rounded-xl border bg-card p-10" icon={Lock} title={t("state.deniedTitle")} description={t("stock.deniedDesc")} />;
}
