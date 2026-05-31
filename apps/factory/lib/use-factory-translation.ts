"use client";

import * as React from "react";
import { useLanguagePreference } from "@maharaja/ui";

export type FactoryLanguage = "en" | "ar";
export type FactoryDir = "ltr" | "rtl";

export type FactoryTranslator = (en: string, ar: string) => string;

export type FactoryTranslation = {
  language: FactoryLanguage;
  isRtl: boolean;
  dir: FactoryDir;
  t: FactoryTranslator;
};

/**
 * Single source for the page-level translation, RTL state, and `dir` attribute
 * used across Factory feature pages. Replaces the duplicated boilerplate:
 *
 *   const { language } = useLanguagePreference();
 *   const isRtl = language === "ar";
 *   const t = React.useCallback((en, ar) => (isRtl ? ar : en), [isRtl]);
 */
export function useFactoryTranslation(): FactoryTranslation {
  const { language } = useLanguagePreference();
  const lang: FactoryLanguage = language === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";
  const dir: FactoryDir = isRtl ? "rtl" : "ltr";
  const t = React.useCallback<FactoryTranslator>((en, ar) => (isRtl ? ar : en), [isRtl]);
  return { language: lang, isRtl, dir, t };
}
