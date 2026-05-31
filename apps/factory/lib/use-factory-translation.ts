"use client";

import * as React from "react";
import { useLanguagePreference } from "@maharaja/ui";
import { translateKey, type FactoryLocale, type TranslationParams } from "./i18n";

export type FactoryLanguage = FactoryLocale;
export type FactoryDir = "ltr" | "rtl";

/**
 * Translator with two call shapes:
 *
 *   t("kitchen.dashboard.title")           // catalogue key
 *   t("alerts.count", { count: 3 })        // catalogue key + {placeholder} params
 *   t("Cancel", "إلغاء")                    // legacy inline (en, ar) pair
 *
 * The key form is the standard for all static text (backed by the JSON
 * catalogue). The legacy inline form remains supported for interpolated /
 * runtime strings that are not yet keyed.
 */
export interface FactoryTranslator {
  (key: string, params?: TranslationParams): string;
  (en: string, ar: string): string;
}

export type FactoryTranslation = {
  language: FactoryLanguage;
  isRtl: boolean;
  dir: FactoryDir;
  t: FactoryTranslator;
};

/**
 * Single source for page-level translation, RTL state, and the `dir` attribute
 * across Factory feature pages. Reads the active language from the shared
 * `AppPreferencesProvider` (the language source of truth) and resolves copy
 * against the JSON catalogue in `apps/factory/localization`.
 */
export function useFactoryTranslation(): FactoryTranslation {
  const { language } = useLanguagePreference();
  const lang: FactoryLanguage = language === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";
  const dir: FactoryDir = isRtl ? "rtl" : "ltr";

  const t = React.useCallback(
    (a: string, b?: string | TranslationParams): string => {
      // Legacy inline pair: t(en, ar).
      if (typeof b === "string") return isRtl ? b : a;
      // Catalogue key (optionally with interpolation params): t(key, params?).
      return translateKey(lang, a, b);
    },
    [isRtl, lang],
  ) as FactoryTranslator;

  return { language: lang, isRtl, dir, t };
}
