"use client";

import * as React from "react";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "maharaja-theme";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function applyThemeClass(theme: Theme) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
  root.style.colorScheme = theme;
}

function writeStorage(theme: Theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
    document.cookie = `${STORAGE_KEY}=${theme}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;
  } catch {
    /* ignore */
  }
}

/**
 * Theme provider.
 *
 * Source-of-truth ordering:
 *   1. `initialTheme` prop (from Server Component reading the cookie) — wins.
 *   2. `defaultTheme` prop (when neither cookie nor explicit prop is set).
 *
 * localStorage is NOT consulted on mount when `initialTheme` is supplied;
 * the cookie that the server saw is authoritative. Once a user toggles, the
 * new value is written to both localStorage AND the cookie, keeping them in
 * sync so the next request renders correctly.
 *
 * When `initialTheme` is omitted (e.g. inside Storybook or non-SSR contexts),
 * we fall back to localStorage on mount.
 */
function ThemeProvider({
  children,
  initialTheme,
  defaultTheme = "light",
}: {
  children: React.ReactNode;
  initialTheme?: Theme;
  defaultTheme?: Theme;
}) {
  const ssrSeeded = initialTheme !== undefined;
  const seed: Theme = initialTheme ?? defaultTheme;
  const [theme, setThemeState] = React.useState<Theme>(seed);

  React.useEffect(() => {
    if (ssrSeeded) {
      // Cookie/SSR is authoritative. Sync localStorage to it so reads remain
      // consistent if the user later opens another tab.
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored !== seed) window.localStorage.setItem(STORAGE_KEY, seed);
      } catch {
        /* ignore */
      }
      applyThemeClass(seed);
      return;
    }
    // No SSR seed — read localStorage as a best-effort fallback.
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
      const next: Theme = stored === "dark" || stored === "light" ? stored : seed;
      // localStorage is an external store used only when no SSR cookie seed exists.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (next !== theme) setThemeState(next);
      applyThemeClass(next);
    } catch {
      applyThemeClass(seed);
    }
    // Mount-only — seed and ssrSeeded are captured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTheme = React.useCallback((next: Theme) => {
    setThemeState(next);
    writeStorage(next);
    applyThemeClass(next);
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = React.useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

function useTheme() {
  const context = React.useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return context;
}

export { ThemeProvider, useTheme, STORAGE_KEY as THEME_STORAGE_KEY };
export type { Theme };
