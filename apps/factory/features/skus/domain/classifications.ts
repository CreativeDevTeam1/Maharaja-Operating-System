export const CLASSIFICATION_LABELS: Record<string, { en: string; ar: string }> = {
  Distribution: { en: "Distribution", ar: "توزيع" },
  Production: { en: "Production", ar: "إنتاج" },
  DistributionProduction: { en: "Distribution + Production", ar: "توزيع + إنتاج" },
};

export const CLASSIFICATION_COLORS: Record<string, string> = {
  Distribution: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  Production: "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400",
  DistributionProduction: "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-400",
};

export function classificationLabel(value: string, language: "en" | "ar"): string {
  const pair = CLASSIFICATION_LABELS[value];
  if (!pair) return value;
  return language === "ar" ? pair.ar : pair.en;
}

export function classificationColor(value: string): string {
  return CLASSIFICATION_COLORS[value] ?? "border-border text-muted-foreground";
}
