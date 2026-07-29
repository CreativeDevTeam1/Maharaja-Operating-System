/**
 * Canonical Factory number/quantity/money formatters.
 *
 * Features that need domain-specific formatting (e.g. batch IDs) keep their own
 * helpers, but money, grams, and percentages must come from here so that the
 * locale, currency, and rounding rules stay consistent across the app.
 */

import type { FactoryTranslator } from "./use-factory-translation";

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

export function formatDuration(totalMinutes: number, t: FactoryTranslator): string {
  const safeMinutes = Math.max(0, Math.floor(Number.isFinite(totalMinutes) ? totalMinutes : 0));

  if (safeMinutes < 60) {
    return `${safeMinutes} ${t("min", "د")}`;
  }

  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;

  if (hours < 24) {
    return minutes > 0
      ? `${hours} ${t("h", "س")} ${minutes} ${t("min", "د")}`
      : `${hours} ${t("h", "س")}`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;

  return remainingHours > 0
    ? `${days} ${t("d", "ي")} ${remainingHours} ${t("h", "س")}`
    : `${days} ${t("d", "ي")}`;
}
