/**
 * Canonical Factory number/quantity/money/date formatters.
 *
 * Features that need domain-specific formatting keep their own helpers, but
 * money, grams, percentages, dates, and IDs must come from here so that locale,
 * currency, and rounding rules stay consistent across the app.
 */

const CAIRO_TZ = "Africa/Cairo";

/** "26 Jul 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: CAIRO_TZ }).format(new Date(iso));
}

/** "26 Jul 2026, 10:32" */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: CAIRO_TZ }).format(new Date(iso));
}

/** First 8 chars of a UUID as an uppercase reference code, e.g. "#5333940D" */
export function shortId(id: string | null | undefined): string {
  if (!id) return "—";
  return `#${id.slice(0, 8).toUpperCase()}`;
}

export function formatMoney(value: number, currency: string = "EGP", fractionDigits?: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: fractionDigits ?? (Math.abs(value) >= 100 ? 0 : 2),
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatGrams(value: number): string {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`;
}

export function formatNumber(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatPercent(value: number, fractionDigits = 1): string {
  return `${formatNumber(value, fractionDigits)}%`;
}

export function formatDuration(
  minutes: number,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const value = Math.max(0, Math.floor(minutes));
  if (value < 60) return t("duration.minutes", { count: value });
  if (value < 1440) return t("duration.hours", { count: Math.floor(value / 60) });
  return t("duration.days", { count: Math.floor(value / 1440) });
}
