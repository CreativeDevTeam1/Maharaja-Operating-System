"use client";

import * as React from "react";

type Language = "en" | "ar";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
};

const LanguageContext = React.createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "maharaja-language";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function applyDocumentLanguage(language: Language) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}

function writeStorage(language: Language) {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
    document.cookie = `${STORAGE_KEY}=${language}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;
  } catch {
    /* ignore */
  }
}

/**
 * Language provider.
 *
 * Source-of-truth ordering:
 *   1. `initialLanguage` prop (from Server Component reading the cookie).
 *   2. `defaultLanguage` prop (when neither cookie nor explicit prop is set).
 *
 * localStorage is NOT consulted on mount when `initialLanguage` is supplied —
 * the cookie that produced the SSR'd `<html dir lang>` is authoritative.
 * On every change, both cookie and localStorage are written so future renders
 * stay in sync.
 */
function LanguageProvider({
  children,
  initialLanguage,
  defaultLanguage = "en",
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
  defaultLanguage?: Language;
}) {
  const ssrSeeded = initialLanguage !== undefined;
  const seed: Language = initialLanguage ?? defaultLanguage;
  const [language, setLanguageState] = React.useState<Language>(seed);

  React.useEffect(() => {
    if (ssrSeeded) {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored !== seed) window.localStorage.setItem(STORAGE_KEY, seed);
      } catch {
        /* ignore */
      }
      applyDocumentLanguage(seed);
      return;
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      const next: Language = stored === "ar" || stored === "en" ? stored : seed;
      if (next !== language) setLanguageState(next);
      applyDocumentLanguage(next);
    } catch {
      applyDocumentLanguage(seed);
    }
    // Mount-only — seed and ssrSeeded are captured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLanguage = React.useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    writeStorage(nextLanguage);
    applyDocumentLanguage(nextLanguage);
  }, []);

  const toggleLanguage = React.useCallback(() => {
    setLanguage(language === "ar" ? "en" : "ar");
  }, [language, setLanguage]);

  const value = React.useMemo(
    () => ({ language, setLanguage, toggleLanguage }),
    [language, setLanguage, toggleLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

function useLanguagePreference() {
  const context = React.useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguagePreference must be used inside AppPreferencesProvider"
    );
  }

  return context;
}

function AppPreferencesProvider({
  children,
  initialLanguage,
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  return <LanguageProvider initialLanguage={initialLanguage}>{children}</LanguageProvider>;
}

export { AppPreferencesProvider, LanguageProvider, useLanguagePreference };
export type { Language };
