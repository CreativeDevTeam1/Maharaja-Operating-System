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

function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="maharaja-theme"
    >
      <LanguageProvider>{children}</LanguageProvider>
    </ThemeProvider>
  );
}

export { AppPreferencesProvider, useLanguagePreference };
export type { Language };
