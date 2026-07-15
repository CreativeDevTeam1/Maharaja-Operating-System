export function formatGrams(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat("en-US").format(Math.round(safe))} g`;
}

export function formatMoney(value: number, fractionDigits?: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const maxFractionDigits = fractionDigits ?? (safe >= 100 ? 0 : 2);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: maxFractionDigits,
  }).format(safe);
}
