import type { FactoryLocale } from "./i18n";

/**
 * Bilingual records returned by the backend (SKUs, locations, employees,
 * shifts) carry both `nameEn` and `nameAr`. Rendering `nameEn` directly leaves
 * English rows in an otherwise Arabic screen, so every display of such a record
 * goes through here.
 *
 * Falls back to the other language when one side is blank — an untranslated row
 * should still render its name rather than an empty cell.
 */
export function localizedName(
  record: { nameEn?: string | null; nameAr?: string | null } | null | undefined,
  locale: FactoryLocale,
): string {
  if (!record) return "";
  const [preferred, fallback] =
    locale === "ar" ? [record.nameAr, record.nameEn] : [record.nameEn, record.nameAr];
  return (preferred?.trim() || fallback?.trim()) ?? "";
}

/** `"CODE - Localized name"` — the standard label for a picker or table cell. */
export function localizedCodeLabel(
  record: { code?: string | null; nameEn?: string | null; nameAr?: string | null } | null | undefined,
  locale: FactoryLocale,
  separator = "-",
): string {
  if (!record) return "";
  const name = localizedName(record, locale);
  if (!record.code) return name;
  return name ? `${record.code} ${separator} ${name}` : record.code;
}
