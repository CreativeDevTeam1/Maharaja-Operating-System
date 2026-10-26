"use client";

import * as React from "react";
import { Label } from "@maharaja/ui";
import type { Channel } from "@/lib/menu-api";
import { usePosTranslation } from "@/lib/use-pos-translation";

/* ------------------------------------------------------------------ */
/* Shared demo data and small helpers for the E2 menu preview pages.   */
/* Field names follow the POS-E2-BE entities. Demo data only.          */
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

export type ChannelKey = "dineIn" | "takeaway" | "delivery";
export const CHANNELS: ChannelKey[] = ["dineIn", "takeaway", "delivery"];

/** App orders carry an app code; each app has its own price column. */
export const APPS = [
  { code: "TALABAT", nameEn: "Talabat", nameAr: "طلبات" },
  { code: "ELMENUS", nameEn: "Elmenus", nameAr: "المنيوز" },
] as const;

/** A price column: one of the three channels, or the App channel with an app code. */
export type Column = { key: string; channel: ChannelKey | "app"; appCode?: string; named?: Named };

export const COLUMNS: Column[] = [
  ...CHANNELS.map((channel) => ({ key: channel, channel })),
  ...APPS.map((app) => ({ key: `app:${app.code}`, channel: "app" as const, appCode: app.code, named: app })),
];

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

/* ------------------------------- outlets ------------------------------- */

/** Same outlets as the E1 branch screen. Empty id = the whole branch. */
export const OUTLETS = [
  { id: "", key: "menu.prices.wholeBranch" },
  { id: "o1", key: "branch.outlet.hall" },
  { id: "o2", key: "branch.outlet.terrace" },
  { id: "o3", key: "branch.outlet.counter" },
  { id: "o4", key: "branch.outlet.delivery" },
] as const;

/* -------------------------------- menu -------------------------------- */

export const CATEGORIES = [
  { id: "c1", nameEn: "Biryani", nameAr: "برياني" },
  { id: "c2", nameEn: "Curry", nameAr: "كاري" },
  { id: "c4", nameEn: "Drinks", nameAr: "مشروبات" },
] as const;

/** One sellable line: an item size. Prices are per column key. */
export type PriceRow = Named & {
  id: string;
  categoryId: string;
  size: Named;
  prices: Record<string, number>;
};

const row = (
  id: string,
  categoryId: string,
  name: Named,
  size: Named,
  dineIn: number,
  takeaway: number,
  delivery: number,
  talabat: number,
  elmenus: number,
): PriceRow => ({
  id,
  categoryId,
  ...name,
  size,
  prices: { dineIn, takeaway, delivery, "app:TALABAT": talabat, "app:ELMENUS": elmenus },
});

const REGULAR = { nameEn: "Regular", nameAr: "عادي" };
const LARGE = { nameEn: "Large", nameAr: "كبير" };

export const PRICE_ROWS: PriceRow[] = [
  row("p1", "c1", { nameEn: "Chicken biryani", nameAr: "برياني فراخ" }, REGULAR, 185, 180, 195, 205, 200),
  row("p2", "c1", { nameEn: "Chicken biryani", nameAr: "برياني فراخ" }, LARGE, 245, 240, 255, 270, 265),
  row("p3", "c1", { nameEn: "Shrimp biryani", nameAr: "برياني جمبري" }, REGULAR, 295, 290, 305, 325, 320),
  row("p4", "c2", { nameEn: "Butter chicken", nameAr: "زبدة فراخ" }, REGULAR, 210, 205, 220, 235, 230),
  row("p5", "c2", { nameEn: "Lamb rogan josh", nameAr: "روغان جوش لحمة" }, REGULAR, 265, 260, 275, 295, 290),
  row("p6", "c4", { nameEn: "Mango lassi", nameAr: "لاسي مانجو" }, { nameEn: "Glass", nameAr: "كوب" }, 75, 75, 80, 85, 85),
  row("p7", "c4", { nameEn: "Mineral water", nameAr: "مياه معدنية" }, { nameEn: "Small", nameAr: "صغيرة" }, 20, 20, 20, 25, 25),
];
