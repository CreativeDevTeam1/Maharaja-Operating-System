import enCatalog from "../localization/en.json";
import arCatalog from "../localization/ar.json";

/**
 * Localization engine for the Factory app.
 *
 * String catalogues live in `apps/factory/localization/<locale>.json` as a flat
 * map of dotted keys (`"<feature>.<slug>"`). Both files share the exact same key
 * set; only the values differ. To add a language:
 *
 *   1. Add `apps/factory/localization/<locale>.json` with the same keys.
 *   2. Register it in `catalogs` below and extend `FactoryLocale`.
 *   3. Add the locale to the shared `Language` union + selector in
 *      `@maharaja/ui` `AppPreferencesProvider` (the language source of truth).
 *
 * Resolution order: requested locale → English fallback → the raw key.
 */
export type FactoryLocale = "en" | "ar";

export type TranslationParams = Record<string, string | number>;

// JSON modules are typed with their literal keys; widen to a string map so the
// resolver can be indexed by an arbitrary runtime key.
const catalogs: Record<FactoryLocale, Record<string, string>> = {
  en: enCatalog,
  ar: arCatalog,
};

/**
 * Resolve a catalogue key for a locale, interpolating `{name}` placeholders
 * from `params`. Falls back to the English value, then to the key itself, so a
 * missing translation degrades visibly rather than rendering blank.
 */
export function translateKey(locale: FactoryLocale, key: string, params?: TranslationParams): string {
  const dict = catalogs[locale] ?? catalogs.en;
  let value = dict[key] ?? catalogs.en[key] ?? key;
  if (params) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.split(`{${name}}`).join(String(replacement));
    }
  }
  return value;
}

/** Whether a key exists in the canonical (English) catalogue. */
export function hasTranslationKey(key: string): boolean {
  return Object.prototype.hasOwnProperty.call(catalogs.en, key);
}
