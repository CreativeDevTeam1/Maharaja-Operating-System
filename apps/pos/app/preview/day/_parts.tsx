"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { cents, receiptTotals, shiftTotals, TODAY_RECEIPTS, type Text } from "../payment/_parts";

/* ------------------------------------------------------------------ */
/* POS-E7 shared parts: the branch's day after the E6 shift. The cash  */
/* safe, today's expenses, the open checks and shifts the day close   */
/* waits for, and the day's totals. Demo data only, built on the E6    */
/* receipts so the shift, the safe and the day close agree.            */
/* ------------------------------------------------------------------ */

export { cents, parseAmount, pick, useMoney } from "../payment/_parts";
export type { Text };

const L = (en: string, ar: string): Text => ({ en, ar });
export const CASHIER = L("Ahmed Samir", "أحمد سمير");
export const MANAGER = L("Mona Kamal", "منى كمال");

/** "14:32", some minutes before now, so the demo day never shows a time that hasn't come yet. */
const ago = (min: number) => new Date(Date.now() - min * 60_000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/* ------------------------------ the E6 shift ------------------------------ */

/** Till 1's shift from the E6 demo: opened with 500 in the morning, counted and closed an hour ago. */
const totals = shiftTotals(TODAY_RECEIPTS);
const OPENING = 500;
const EXPECTED = cents(OPENING + totals.cashSales + totals.cashTips - totals.cashRefunds);
export const SHIFTS = [
  { id: "s1", till: L("Till 1", "الدرج 1"), cashier: CASHIER, openedAt: ago(420), closedAt: ago(60) as string | null, opening: OPENING, expected: EXPECTED, counted: EXPECTED },
];

/* ------------------------------- open checks ------------------------------ */

/** Checks still open on the tables when the day close starts. */
export const OPEN_CHECKS = [
  { number: "1046", table: "3", total: 412.5 },
  { number: "1047", table: "8", total: 189 },
];

/* -------------------------------- expenses -------------------------------- */

export const EXPENSE_CATEGORIES = ["supplies", "maintenance", "utilities", "transport", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type Expense = { id: string; time: string; category: ExpenseCategory; note: Text; amount: number; file: string; by: Text };

/* ------------------------------- cash safe ------------------------------- */

/** Money into the safe is positive, out is negative. */
export type MoveKind = "float" | "drop" | "expense" | "bank" | "change";
export type SafeMove = { id: string; time: string; kind: MoveKind; amount: number; by: Text; detail?: Text; ref?: string };

/** Cash in the safe when the day opened, carried from yesterday's close. */
export const SAFE_OPENING = 5000;

/**
 * One store for the whole demo, so an expense saved on the expenses screen shows in the safe and the
 * day close. A page reload starts it over.
 */
const day = {
  expenses: [
    { id: "e1", time: ago(300), category: "utilities", note: L("Two gas cylinders for the kitchen", "أسطوانتا غاز للمطبخ"), amount: 350, file: "gas-invoice.jpg", by: MANAGER },
    { id: "e2", time: ago(210), category: "supplies", note: L("Cleaning supplies", "أدوات نظافة"), amount: 120, file: "cleaning-receipt.jpg", by: MANAGER },
  ] as Expense[],
  moves: [
    { id: "m1", time: ago(425), kind: "float", amount: -OPENING, by: MANAGER, detail: L("Starting cash for Till 1 · Ahmed Samir", "نقدية بداية الدرج 1 · أحمد سمير") },
    { id: "m2", time: ago(300), kind: "expense", amount: -350, by: MANAGER, detail: L("Two gas cylinders for the kitchen", "أسطوانتا غاز للمطبخ") },
    { id: "m3", time: ago(210), kind: "expense", amount: -120, by: MANAGER, detail: L("Cleaning supplies", "أدوات نظافة") },
    { id: "m4", time: ago(60), kind: "drop", amount: EXPECTED, by: CASHIER, detail: L("Till 1 closed · cash counted", "قفل الدرج 1 · النقدية المعدودة") },
    { id: "m5", time: ago(20), kind: "bank", amount: -3000, by: MANAGER, ref: "DEP-20114" },
  ] as SafeMove[],
  openChecks: OPEN_CHECKS.length,
  closedAt: null as string | null,
  /** The cash counted in the safe at the day close; the safe really holds this. */
  safeCounted: null as number | null,
};

const listeners = new Set<() => void>();
let version = 0;
function changed() {
  version += 1;
  listeners.forEach((l) => l());
}
/** Re-renders a screen when the demo day changes. */
export function useDay() {
  React.useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => version,
  );
  return day;
}

const now = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const safeBalance = () => cents(SAFE_OPENING + day.moves.reduce((s, m) => s + m.amount, 0));

export function addExpense(e: Omit<Expense, "id" | "time">) {
  const time = now();
  const id = `e${day.expenses.length + 1}-${Date.now()}`;
  day.expenses.push({ ...e, id, time });
  // an expense saved without a note shows on the safe as "Expense" alone
  day.moves.push({ id: `m-${id}`, time, kind: "expense", amount: -e.amount, by: e.by, detail: e.note.en.trim() ? e.note : undefined });
  changed();
}

export function addMove(m: Omit<SafeMove, "id" | "time">) {
  day.moves.push({ ...m, id: `m${day.moves.length + 1}-${Date.now()}`, time: now() });
  changed();
}

/** Demo only: the cashier settled the open checks, so a re-check finds none. */
export function settleOpenChecks() {
  day.openChecks = 0;
  changed();
}

export function closeDay(safeCounted: number) {
  day.closedAt = now();
  day.safeCounted = safeCounted;
  changed();
}

/* ------------------------------- day totals ------------------------------- */

/** The day's money, from the same E6 receipts the shift counts. */
export function dayTotals() {
  const live = TODAY_RECEIPTS.filter((r) => !r.cancelled);
  const cancelled = TODAY_RECEIPTS.filter((r) => r.cancelled);
  const by = (m: "cash" | "card" | "wallet") => cents(live.flatMap((r) => r.payments).filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0));
  const t = live.map((r) => receiptTotals(r).totals);
  const tips = cents(t.reduce((s, x) => s + x.tip, 0));
  return {
    receipts: live.length,
    sales: cents(t.reduce((s, x) => s + x.bill, 0)),
    discounts: cents(t.reduce((s, x) => s + x.discount, 0)),
    tips,
    cash: by("cash"),
    card: by("card"),
    wallet: by("wallet"),
    cancelled: cancelled.length,
    cancelledAmount: cents(cancelled.reduce((s, r) => s + receiptTotals(r).totals.due, 0)),
    expenses: cents(day.expenses.reduce((s, e) => s + e.amount, 0)),
    cashDifference: cents(SHIFTS.reduce((s, x) => s + (x.counted - x.expected), 0)),
  };
}

/* --------------------------------- states --------------------------------- */

export type ScreenState = "ready" | "loading" | "empty" | "error" | "denied";
const STATES: ScreenState[] = ["loading", "empty", "error", "denied"];

/** The design's states, opened from the hub with ?state= so the client can see each one. */
export function useScreenState(): ScreenState {
  const raw = useSearchParams().get("state");
  return STATES.find((s) => s === raw) ?? "ready";
}

/** Loading, error and no-permission look the same on every E7 screen; empty is the screen's own. */
export function StateView({ state, errorTitle, loading, onRetry }: { state: "loading" | "error" | "denied"; errorTitle: string; loading?: React.ReactNode; onRetry?: () => void }) {
  const { t } = usePosTranslation();
  const router = useRouter();
  const pathname = usePathname();
  if (state === "loading")
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t("state.loadingLabel")}>
        {loading ?? (
          <>
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </>
        )}
      </div>
    );
  if (state === "error") return <ErrorState className="rounded-xl border bg-card p-10" title={errorTitle} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={onRetry ?? (() => router.replace(pathname))} />;
  return <EmptyState className="rounded-xl border bg-card p-10" icon={Lock} title={t("state.deniedTitle")} description={t("day.deniedDesc")} />;
}
