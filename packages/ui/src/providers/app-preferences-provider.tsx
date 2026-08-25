"use client";

import * as React from "react";

type Language = "en" | "ar";

type AccessibilityMessages = {
  loading: string;
  loadingCard: string;
  loadingRows: string;
  previous: string;
  next: string;
  previousPage: string;
  nextPage: string;
  morePages: string;
  previousSlide: string;
  nextSlide: string;
  close: string;
  dismiss: string;
  pagination: string;
  scrollableDataTable: string;
  printTable: string;
  rowActions: string;
  chartLegend: string;
  loadingChart: string;
  noChartData: string;
  chartUnavailable: string;
  rowsPerPage: string;
  showingRows: (from: number, to: number, total: number) => string;
  pageOf: (page: number, totalPages: number) => string;
  goToPage: (page: number) => string;
  notifications: string;
  unreadNotifications: (count: number) => string;
  caughtUp: string;
  viewAll: string;
  markAllRead: string;
  commandPalette: string;
  searchCommands: string;
  sidebar: string;
  sidebarDescription: string;
  toggleSidebar: string;
  lightMode: string;
  darkMode: string;
  switchToLightMode: string;
  switchToDarkMode: string;
  english: string;
  arabic: string;
  switchToEnglish: string;
  switchToArabic: string;
};

type AccessibilityMessageOverrides = Partial<
  Record<Language, Partial<AccessibilityMessages>>
>;

const ACCESSIBILITY_MESSAGES: Record<Language, AccessibilityMessages> = {
  en: {
    loading: "Loading…",
    loadingCard: "Loading card",
    loadingRows: "Loading rows",
    previous: "Previous",
    next: "Next",
    previousPage: "Go to previous page",
    nextPage: "Go to next page",
    morePages: "More pages",
    previousSlide: "Previous slide",
    nextSlide: "Next slide",
    close: "Close",
    dismiss: "Dismiss",
    pagination: "Pagination",
    scrollableDataTable: "Scrollable data table",
    printTable: "Print table",
    rowActions: "Row actions",
    chartLegend: "Chart legend",
    loadingChart: "Loading chart",
    noChartData: "No chart data",
    chartUnavailable: "Chart unavailable",
    rowsPerPage: "Rows per page",
    showingRows: (from, to, total) => `Showing ${from}\u2013${to} of ${total}`,
    pageOf: (page, totalPages) => `Page ${page} of ${totalPages}`,
    goToPage: (page) => `Go to page ${page}`,
    notifications: "Notifications",
    unreadNotifications: (count) =>
      `${count} unread notification${count === 1 ? "" : "s"}`,
    caughtUp: "You're all caught up.",
    viewAll: "View all",
    markAllRead: "Mark all read",
    commandPalette: "Command palette",
    searchCommands: "Search for a command to run…",
    sidebar: "Sidebar",
    sidebarDescription: "Displays the mobile sidebar.",
    toggleSidebar: "Toggle sidebar",
    lightMode: "Light mode",
    darkMode: "Dark mode",
    switchToLightMode: "Switch to light mode",
    switchToDarkMode: "Switch to dark mode",
    english: "English",
    arabic: "Arabic",
    switchToEnglish: "Switch to English",
    switchToArabic: "Switch to Arabic",
  },
  ar: {
    loading: "جارٍ التحميل…",
    loadingCard: "جارٍ تحميل البطاقة",
    loadingRows: "جارٍ تحميل الصفوف",
    previous: "السابق",
    next: "التالي",
    previousPage: "الانتقال إلى الصفحة السابقة",
    nextPage: "الانتقال إلى الصفحة التالية",
    morePages: "صفحات إضافية",
    previousSlide: "الشريحة السابقة",
    nextSlide: "الشريحة التالية",
    close: "إغلاق",
    dismiss: "تجاهل",
    pagination: "ترقيم الصفحات",
    scrollableDataTable: "جدول بيانات قابل للتمرير",
    printTable: "طباعة الجدول",
    rowActions: "إجراءات الصف",
    chartLegend: "مفتاح الرسم البياني",
    loadingChart: "جارٍ تحميل الرسم البياني",
    noChartData: "لا توجد بيانات للرسم البياني",
    chartUnavailable: "الرسم البياني غير متاح",
    rowsPerPage: "صفوف لكل صفحة",
    showingRows: (from, to, total) => `عرض ${from}\u2013${to} من ${total}`,
    pageOf: (page, totalPages) => `الصفحة ${page} من ${totalPages}`,
    goToPage: (page) => `الانتقال إلى الصفحة ${page}`,
    notifications: "الإشعارات",
    unreadNotifications: (count) => `${count} من الإشعارات غير المقروءة`,
    caughtUp: "لا توجد إشعارات جديدة.",
    viewAll: "عرض الكل",
    markAllRead: "تحديد الكل كمقروء",
    commandPalette: "لوحة الأوامر",
    searchCommands: "ابحث عن أمر لتنفيذه…",
    sidebar: "الشريط الجانبي",
    sidebarDescription: "يعرض الشريط الجانبي على الهاتف.",
    toggleSidebar: "تبديل الشريط الجانبي",
    lightMode: "الوضع الفاتح",
    darkMode: "الوضع الداكن",
    switchToLightMode: "التبديل إلى الوضع الفاتح",
    switchToDarkMode: "التبديل إلى الوضع الداكن",
    english: "الإنجليزية",
    arabic: "العربية",
    switchToEnglish: "التبديل إلى الإنجليزية",
    switchToArabic: "التبديل إلى العربية",
  },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  accessibilityMessages?: AccessibilityMessageOverrides;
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
  accessibilityMessages,
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
  defaultLanguage?: Language;
  accessibilityMessages?: AccessibilityMessageOverrides;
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
      // localStorage is an external store used only when no SSR cookie seed exists.
      // eslint-disable-next-line react-hooks/set-state-in-effect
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
    () => ({ language, setLanguage, toggleLanguage, accessibilityMessages }),
    [language, setLanguage, toggleLanguage, accessibilityMessages]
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

function useAccessibilityMessages(overrides?: Partial<AccessibilityMessages>) {
  const context = React.useContext(LanguageContext);
  const language =
    context?.language ??
    (typeof document !== "undefined" && document.documentElement.lang === "ar" ? "ar" : "en");
  return React.useMemo(
    () => ({
      ...ACCESSIBILITY_MESSAGES[language],
      ...context?.accessibilityMessages?.[language],
      ...overrides,
    }),
    [context?.accessibilityMessages, language, overrides],
  );
}

function AppPreferencesProvider({
  children,
  initialLanguage,
  accessibilityMessages,
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
  accessibilityMessages?: AccessibilityMessageOverrides;
}) {
  return (
    <LanguageProvider
      initialLanguage={initialLanguage}
      accessibilityMessages={accessibilityMessages}
    >
      {children}
    </LanguageProvider>
  );
}

export {
  ACCESSIBILITY_MESSAGES,
  AppPreferencesProvider,
  LanguageProvider,
  useAccessibilityMessages,
  useLanguagePreference,
};
export type { AccessibilityMessageOverrides, AccessibilityMessages, Language };
