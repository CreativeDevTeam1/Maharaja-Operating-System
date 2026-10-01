import enCatalog from "../localization/en.json";
import arCatalog from "../localization/ar.json";

/**
 * Localization engine for the POS app.
 *
 * String catalogues live in `apps/pos/localization/<locale>.json` as a flat
 * map of dotted keys (`"<feature>.<slug>"`). Both files share the exact same
 * key set; only the values differ. Mirrors `apps/factory/lib/i18n.ts` — keep
 * the two in sync if the pattern changes.
 *
 * Resolution order: requested locale → English fallback → the raw key.
 */
export type PosLocale = "en" | "ar";

export type TranslationParams = Record<string, string | number>;

const catalogs: Record<PosLocale, Record<string, string>> = {
  en: enCatalog,
  ar: arCatalog,
};

/**
 * Resolve a catalogue key for a locale, interpolating `{name}` placeholders
 * from `params`. Falls back to the English value, then to the key itself, so a
 * missing translation degrades visibly rather than rendering blank.
 */
export function translateKey(locale: PosLocale, key: string, params?: TranslationParams): string {
  const dict = catalogs[locale] ?? catalogs.en;
  let value = dict[key] ?? catalogs.en[key] ?? key;
  if (params) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.split(`{${name}}`).join(String(replacement));
    }
  }
  return value;
}
