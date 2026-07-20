export const CLASSIFICATION_LABELS: Record<string, { en: string; ar: string }> = {
  Distribution: { en: "Distribution", ar: "توزيع" },
  Production: { en: "Production", ar: "إنتاج" },
  DistributionProduction: { en: "Distribution + Production", ar: "توزيع + إنتاج" },
};

export const CLASSIFICATION_COLORS: Record<string, string> = {
  Distribution: "border-info/40 bg-info/10 text-info-foreground dark:text-info-foreground",
  Production: "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground",
  DistributionProduction: "border-primary/30 bg-primary/10 text-primary dark:text-busy-foreground",
};

export function classificationLabel(value: string, language: "en" | "ar"): string {
  const pair = CLASSIFICATION_LABELS[value];
  if (!pair) return value;
  return language === "ar" ? pair.ar : pair.en;
}

export function classificationColor(value: string): string {
  return CLASSIFICATION_COLORS[value] ?? "border-border text-muted-foreground";
}
