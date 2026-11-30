"use client";

import * as React from "react";
import { Skeleton } from "@maharaja/ui";
import type { QueryState } from "@/app/admin/admin-query";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { StateView, useScreenState } from "./_parts";

/* ------------------------------------------------------------------ */
/* POS-E9-FE: the screens read stockApi. The hub's "screen states"    */
/* links (?state=) still show each design state, so the design stays  */
/* whole for review; without ?state= the screen is live.              */
/* ------------------------------------------------------------------ */

export { unitLabel, useSkuQty } from "../menu/ingredients-tab";

/**
 * What to show instead of the screen: a design state from ?state=, no access, the load's error or
 * loading. null = the data is here (or ?state=empty, which the screen draws itself).
 */
export function useGate<T>({
  query,
  allowed,
  errorTitle,
  loading,
}: {
  query: QueryState<T>;
  allowed: boolean;
  errorTitle: string;
  loading?: React.ReactNode;
}): { view: React.ReactNode | null; empty: boolean } {
  const state = useScreenState();
  const skeleton = loading ?? <Skeleton className="h-64 w-full rounded-xl" />;
  if (state === "loading") return { view: <StateView state="loading" errorTitle="" loading={skeleton} />, empty: false };
  if (state === "error" || state === "denied") return { view: <StateView state={state} errorTitle={errorTitle} />, empty: false };
  if (state === "empty") return { view: null, empty: true };
  if (!allowed) return { view: <StateView state="denied" errorTitle={errorTitle} />, empty: false };
  if (query.error) return { view: <StateView state="error" errorTitle={errorTitle} onRetry={query.reload} />, empty: false };
  if (query.data === undefined) return { view: <StateView state="loading" errorTitle="" loading={skeleton} />, empty: false };
  return { view: null, empty: false };
}

/** "السبت" / "Saturday", for when something was sent or held. */
export function useDay() {
  const { language } = usePosTranslation();
  return (iso: string) => new Date(iso).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long" });
}

/** A name in the screen's language. */
export function useName() {
  const { language } = usePosTranslation();
  return (x: { nameEn: string; nameAr: string } | { itemNameEn: string; itemNameAr: string }) =>
    "nameEn" in x ? (language === "ar" ? x.nameAr : x.nameEn) : language === "ar" ? x.itemNameAr : x.itemNameEn;
}
