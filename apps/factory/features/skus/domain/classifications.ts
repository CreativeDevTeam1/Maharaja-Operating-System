export const CLASSIFICATION_LABELS: Record<string, { en: string; ar: string }> = {
  Raw: { en: "Raw", ar: "خام" },
  Packaging: { en: "Packaging", ar: "تغليف" },
  Finished: { en: "Finished", ar: "منتج نهائي" },
  Consumable: { en: "Consumable", ar: "مستهلك" },
};

export const CLASSIFICATION_COLORS: Record<string, string> = {
  Raw: "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  Packaging: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  Finished: "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
  Consumable: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
};

export function classificationLabel(value: string, language: "en" | "ar"): string {
  const pair = CLASSIFICATION_LABELS[value];
  if (!pair) return value;
  return language === "ar" ? pair.ar : pair.en;
}

export function classificationColor(value: string): string {
  return CLASSIFICATION_COLORS[value] ?? "border-border text-muted-foreground";
}
