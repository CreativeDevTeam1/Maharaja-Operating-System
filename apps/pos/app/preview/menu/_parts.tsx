"use client";

import * as React from "react";
import { Label } from "@maharaja/ui";
import type { Channel } from "@/lib/menu-api";
import { usePosTranslation } from "@/lib/use-pos-translation";

/* ------------------------------------------------------------------ */
/* Small helpers shared by the E2 menu pages.                          */
/* ------------------------------------------------------------------ */

export type Named = { nameEn: string; nameAr: string };

/** Picks the name in the current language, falling back to the other one. */
export function useLabel() {
  const { language } = usePosTranslation();
  return React.useCallback(
    (row: Named) => (language === "ar" ? row.nameAr || row.nameEn : row.nameEn || row.nameAr),
    [language],
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-xs text-danger-foreground">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Formats a price with two decimals, the way the back end stores it. */
export const money = (value: number) => value.toFixed(2);

/** True when the text is a number of 0 or more with at most two decimals. */
export const isPrice = (text: string) => /^\d+(\.\d{1,2})?$/.test(text.trim());

/* ------------------------------ channels ------------------------------ */

/** App orders carry an app code; each app has its own price column. */
export const APPS = [
  { code: "TALABAT", nameEn: "Talabat", nameAr: "طلبات" },
  { code: "ELMENUS", nameEn: "Elmenus", nameAr: "المنيوز" },
] as const;

/** A price column on the real API: a channel, or the App channel with one app's code. */
export type PriceColumn = { key: string; channel: Channel; appCode: string | null };

/** The three channels, then one column per known app plus any app the branch already has prices for. */
export function priceColumns(prices: { channel: Channel; appCode: string | null }[]): PriceColumn[] {
  const apps = new Set<string>(APPS.map((a) => a.code));
  prices.forEach((p) => p.appCode && apps.add(p.appCode));
  return [
    ...(["DineIn", "Takeaway", "Delivery"] as const).map((channel) => ({ key: channel, channel, appCode: null })),
    ...[...apps].map((code) => ({ key: `App:${code}`, channel: "App" as const, appCode: code })),
  ];
}

/** "Dine-in", or the app's name for an app column. */
export function useColumnTitle() {
  const { t } = usePosTranslation();
  const label = useLabel();
  return (column: PriceColumn) => {
    if (!column.appCode) return t(`menu.channel.${column.channel[0].toLowerCase()}${column.channel.slice(1)}`);
    const app = APPS.find((a) => a.code === column.appCode);
    return app ? label(app) : column.appCode;
  };
}
