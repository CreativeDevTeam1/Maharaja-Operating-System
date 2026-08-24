import type { FactoryTranslator } from "./use-factory-translation";

const roleLabels: Record<string, [string, string]> = {
  general_manager: ["General Manager", "المدير العام"],
  super_manager: ["Super Manager", "المدير الأعلى"],
  kitchen_manager: ["Kitchen Manager", "مدير المطبخ"],
  inventory_manager: ["Inventory Manager", "مدير المخزون"],
  factory_admin: ["Factory Admin", "مسؤول النظام"],
};

/** Translates a backend role slug (e.g. "general_manager") or its display name (e.g. "General Manager") into the active language. */
export function roleLabel(role: string, t: FactoryTranslator): string {
  const normalized = role.trim();
  const bySlug = roleLabels[normalized];
  if (bySlug) return t(bySlug[0], bySlug[1]);

  const bySlugified = roleLabels[normalized.toLowerCase().replaceAll(" ", "_")];
  if (bySlugified) return t(bySlugified[0], bySlugified[1]);

  return normalized.replaceAll("_", " ");
}
