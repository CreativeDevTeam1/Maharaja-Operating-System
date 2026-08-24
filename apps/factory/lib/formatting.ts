/**
 * Canonical Factory number/quantity/money/date formatters.
 *
 * Features that need domain-specific formatting keep their own helpers, but
 * money, grams, percentages, dates, and IDs must come from here so that locale,
 * currency, and rounding rules stay consistent across the app.
 */

const CAIRO_TZ = "Africa/Cairo";

/**
 * Rows reach these from many mappers, and some carry a placeholder ("-", "—")
 * where a date was missing. `Intl.format` throws "Invalid time value" on those,
 * which takes the whole page down, so an unparseable value renders as a dash.
 */
function parsed(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "26 Jul 2026" */
export function formatDate(iso: string | null | undefined): string {
  const date = parsed(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: CAIRO_TZ }).format(date);
}

/** "26 Jul 2026, 10:32" (or its Arabic equivalent). */
export function formatDateTime(iso: string | null | undefined, locale: "en" | "ar" = "en"): string {
  const date = parsed(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: CAIRO_TZ,
  }).format(date);
}

/** "10:32" — always Cairo time, regardless of the viewer's own browser timezone. */
export function formatTime(iso: string | null | undefined): string {
  const date = parsed(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: CAIRO_TZ }).format(date);
}

/**
 * Converts a Cairo wall-clock date+time (e.g. a shift's start time on a given work date) to
 * the real UTC instant it represents, DST-aware. Needed before comparing against a UTC-ISO
 * value from the API (e.g. clockInAt) — without this, the comparison silently assumes the
 * viewer's browser is set to Cairo time, which breaks the moment someone views the page from
 * elsewhere, and drifts by up to an hour across Egypt's DST boundary either way.
 */
export function cairoWallClockToUtc(dateStr: string, timeStr: string): Date {
  const naiveUtc = new Date(`${dateStr}T${timeStr}:00Z`);
  const offsetMinutes = cairoOffsetMinutesAt(naiveUtc);
  return new Date(naiveUtc.getTime() - offsetMinutes * 60_000);
}

function cairoOffsetMinutesAt(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CAIRO_TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
    .formatToParts(date)
    .reduce<Record<string, string>>((acc, part) => {
      if (part.type !== "literal") acc[part.type] = part.value;
      return acc;
    }, {});
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - date.getTime()) / 60_000);
}

/**
 * First 8 chars of a UUID as an uppercase reference code, e.g. "#5333940D",
 * or "KR-5333940D" when the record type has a prefix.
 *
 * ponytail: display-only. Records that grow a real server-issued code (the way
 * ProductionBatch has BatchCode) should show that instead.
 */
export function shortId(id: string | null | undefined, prefix?: string): string {
  if (!id) return "—";
  if (prefix && id.toUpperCase().startsWith(`${prefix.toUpperCase()}-`)) return id;
  if (!prefix && id.startsWith("#")) return id;
  const code = id.slice(0, 8).toUpperCase();
  return prefix ? `${prefix}-${code}` : `#${code}`;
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

export function formatQuantity(value: number, unit: string, language: "en" | "ar" = "en"): string {
  const normalizedUnit = unit.trim().toLowerCase();
  const label = language === "ar"
    ? ({ g: "جم", ml: "مل", pcs: "قطعة" } as Record<string, string>)[normalizedUnit] ?? unit
    : normalizedUnit;
  return `${new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US", {
    maximumFractionDigits: normalizedUnit === "pcs" ? 0 : 4,
  }).format(Number.isFinite(value) ? value : 0)} ${label}`;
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
