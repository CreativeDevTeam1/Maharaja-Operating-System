"use client";

import * as React from "react";
import { useLanguagePreference } from "@maharaja/ui";
import { translateKey, type PosLocale, type TranslationParams } from "./i18n";

export type PosLanguage = PosLocale;
export type PosDir = "ltr" | "rtl";

export type PosTranslator = (key: string, params?: TranslationParams) => string;

export type PosTranslation = {
  language: PosLanguage;
  isRtl: boolean;
  dir: PosDir;
  t: PosTranslator;
};

/**
 * Single source for page-level translation, RTL state, and the `dir` attribute
 * across POS preview pages. Reads the active language from the shared
 * `AppPreferencesProvider` and resolves copy against the JSON catalogue in
 * `apps/pos/localization`. Mirrors `useFactoryTranslation`.
 */
export function usePosTranslation(): PosTranslation {
  const { language } = useLanguagePreference();
  const lang: PosLanguage = language === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";
  const dir: PosDir = isRtl ? "rtl" : "ltr";

  const t = React.useCallback<PosTranslator>(
    (key, params) => translateKey(lang, key, params),
    [lang],
  );

  return { language: lang, isRtl, dir, t };
}
