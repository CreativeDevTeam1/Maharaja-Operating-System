export function formatMoney(value: number, fractionDigits?: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  // Always show both minor units. Dropping them above 100 rendered a 1,200.49 line
  // total as "EGP 1,200" — the piastres are still in the invoice the supplier sends,
  // and this is the screen where that cost enters the system.
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 2,
    maximumFractionDigits: fractionDigits ?? 2,
  }).format(safe);
}

export function formatGrams(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat("en-US").format(Math.round(safe))} g`;
}

export function formatUnitOfMeasure(unit: string, language: "ar" | "en"): string {
  if (language !== "ar") return unit;
  return ({ g: "جم", ml: "مل", pcs: "قطعة" } as Record<string, string>)[unit.toLowerCase()] ?? unit;
}

export function receiptEntryUnit(unit: string, language: "ar" | "en"): string {
  const normalized = unit.toLowerCase();
  if (normalized === "g") return language === "ar" ? "كجم" : "kg";
  if (normalized === "ml") return language === "ar" ? "لتر" : "L";
  return formatUnitOfMeasure(unit, language);
}

export function receiptEntryQuantity(value: string, unit: string): string {
  if (value === "") return "";
  const quantity = Number(value);
  return String(["g", "ml"].includes(unit.toLowerCase()) ? quantity * 1_000 : quantity);
}

export function displayReceiptQuantity(value: string, unit: string): string {
  if (value === "") return "";
  const quantity = Number(value);
  return String(["g", "ml"].includes(unit.toLowerCase()) ? quantity / 1_000 : quantity);
}

export function formatQuantity(value: number, unit: string, language: "ar" | "en"): string {
  return `${formatNumber(value)} ${formatUnitOfMeasure(unit, language)}`;
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-US").format(Math.round(safe));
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
