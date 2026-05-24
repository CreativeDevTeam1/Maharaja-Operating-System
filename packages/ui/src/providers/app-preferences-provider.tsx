"use client";

import * as React from "react";
import { ThemeProvider } from "next-themes";

type Language = "en" | "ar";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
};

const LanguageContext = React.createContext<LanguageContextValue | null>(null);

function applyDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}

function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = React.useState<Language>("en");

  React.useEffect(() => {
    const stored = window.localStorage.getItem("maharaja-language");
    const initialLanguage = stored === "ar" ? "ar" : "en";
    setLanguageState(initialLanguage);
    applyDocumentLanguage(initialLanguage);
  }, []);

  const setLanguage = React.useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    window.localStorage.setItem("maharaja-language", nextLanguage);
    document.cookie = `maharaja-language=${nextLanguage}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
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

// ThemeProvider is intentionally excluded here — it must be rendered
// in a Server Component (root layout) so its inline script executes correctly
// in React 19. Use <ThemeProvider> from next-themes directly in layout.tsx.
function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  return <LanguageProvider>{children}</LanguageProvider>;
}

export { AppPreferencesProvider, LanguageProvider, useLanguagePreference };
export type { Language };
