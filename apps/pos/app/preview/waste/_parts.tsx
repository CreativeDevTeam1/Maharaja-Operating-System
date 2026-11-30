"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { cents, lineCost, pick, recipe, recipeCost, type Text } from "../stock/_parts";

/* ------------------------------------------------------------------ */
/* POS-E10 shared parts: cancelling a sent line or order, Cooked or   */
/* Not cooked, and the cancelled and wasted report. Demo data only,   */
/* from the branch stock loop design (phase 3).                        */
/* ------------------------------------------------------------------ */

export { pick };
export type { Text };
const L = (en: string, ar: string): Text => ({ en, ar });

/** The reasons the manager-approval dialog already uses, so a reason means the same everywhere. */
export const REASONS = ["customerChange", "kitchenError", "wrongEntry", "goodwill", "other"] as const;
export type Reason = (typeof REASONS)[number];

/** Not cooked: the hold goes back to stock. Cooked: waste at recipe cost, with a responsible person. */
export type Outcome = "notCooked" | "cooked";

/** The branch staff a responsible person is picked from. */
export const STAFF = ["Ahmed Samir", "Mona Kamal", "Youssef Adel", "Karim Fathy"];

/** The demo manager approval: these work; a wrong PIN counts down, then locks for 15 minutes. */
export const DEMO_APPROVER = { username: "pos.manager", pin: "1234", name: "Mona Kamal" };
export const PIN_TRIES = 3;

/** One sent line; `portionCost` is the recipe cost of one portion, what one cooked portion wastes. */
export type SentLine = { id: string; name: Text; qty: number; portionCost: number };
export type SentOrder = { number: string; table: string | null; minutesAgo: number; lines: SentLine[] };

/** POS-10.1: an order in the kitchen, from the E9 recipes, so its costs match the ingredients screen. */
export const ORDER: SentOrder = {
  number: "1052",
  table: "4",
  minutesAgo: 20,
  lines: [
    { id: "w1", name: L("Mixed grill", "مشاوي مشكلة"), qty: 3, portionCost: recipeCost(recipe("rcp-mixed-grill")) },
    { id: "w2", name: L("Chicken shawarma plate", "طبق شاورما فراخ"), qty: 2, portionCost: recipeCost(recipe("rcp-shawarma")) },
    { id: "w3", name: L("Pepsi", "بيبسي"), qty: 1, portionCost: lineCost("sku-pepsi", 1) },
  ],
};

/** POS-10.7: one cancellation. cost is 0 when not cooked: the ingredients went back to stock. */
export type Cancellation = {
  id: string;
  atUtc: string;
  orderNumber: string;
  item: Text;
  qty: number;
  reason: Reason;
  outcome: Outcome;
  responsible: string | null;
  approver: string;
  cost: number;
};

const ago = (days: number, minutes = 0) => new Date(Date.now() - days * 86_400_000 - minutes * 60_000).toISOString();
const MIXED = L("Mixed grill", "مشاوي مشكلة");
const SHAWARMA = L("Chicken shawarma plate", "طبق شاورما فراخ");
const ICE = L("Ice cream", "آيس كريم");

/** POS-10.7: demo cancellations over the last month; the shawarma one today matches the E9 losses. */
const SEED: Cancellation[] = [
  { id: "c1", atUtc: ago(0, 180), orderNumber: "1030", item: SHAWARMA, qty: 1, reason: "kitchenError", outcome: "cooked", responsible: "Youssef Adel", approver: "Mona Kamal", cost: recipeCost(recipe("rcp-shawarma")) },
  { id: "c2", atUtc: ago(0, 95), orderNumber: "1041", item: ICE, qty: 2, reason: "customerChange", outcome: "notCooked", responsible: null, approver: "Mona Kamal", cost: 0 },
  { id: "c3", atUtc: ago(4, 30), orderNumber: "1002", item: MIXED, qty: 1, reason: "wrongEntry", outcome: "cooked", responsible: "Ahmed Samir", approver: "Mona Kamal", cost: recipeCost(recipe("rcp-mixed-grill")) },
  { id: "c4", atUtc: ago(9, 10), orderNumber: "0977", item: SHAWARMA, qty: 2, reason: "goodwill", outcome: "cooked", responsible: "Karim Fathy", approver: "Mona Kamal", cost: cents(recipeCost(recipe("rcp-shawarma")) * 2) },
  { id: "c5", atUtc: ago(20, 5), orderNumber: "0912", item: MIXED, qty: 1, reason: "customerChange", outcome: "notCooked", responsible: null, approver: "Mona Kamal", cost: 0 },
];

/**
 * The cancellations in this demo, shared by the cancel screen and the report, so a cancellation
 * made on one shows on the other. A page reload starts it over.
 */
let records = [...SEED];
const listeners = new Set<() => void>();
export function addCancellation(c: Cancellation) {
  records = [c, ...records];
  listeners.forEach((l) => l());
}
export function useCancellations() {
  return React.useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => records,
    () => records,
  );
}

export { cents };

/* --------------------------------- states --------------------------------- */

export type ScreenState = "ready" | "loading" | "empty" | "error" | "denied";
const STATES: ScreenState[] = ["loading", "empty", "error", "denied"];

/** The design's states, opened from the hub with ?state= so the client can see each one. */
export function useScreenState(): ScreenState {
  const raw = useSearchParams().get("state");
  return STATES.find((s) => s === raw) ?? "ready";
}

/** Loading, error and no-permission look the same on every E10 screen; empty is the screen's own. */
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
  return <EmptyState className="rounded-xl border bg-card p-10" icon={Lock} title={t("state.deniedTitle")} description={t("waste.deniedDesc")} />;
}
