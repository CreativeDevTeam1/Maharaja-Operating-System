export function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatGrams(value: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`;
}
