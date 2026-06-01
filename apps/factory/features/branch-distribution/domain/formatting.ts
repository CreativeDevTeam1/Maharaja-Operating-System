export function formatGrams(value: number | null): string {
  if (value === null) return "-";
  const safe = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat("en-US").format(Math.round(safe))} g`;
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 3,
  }).format(Number.isFinite(value) ? value : 0);
}

export function parseDateValue(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

export function formatDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
