"use client";

import * as React from "react";
import { LanguagesIcon, MenuIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button } from "#components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "#components/tooltip";
import {
  useAccessibilityMessages,
  useLanguagePreference,
} from "#providers/app-preferences-provider";
import { useTheme } from "#providers/theme-provider";

type AppNavbarProps = {
  appName: string;
  /** App-specific controls shown after the theme and language buttons, e.g. an account menu. */
  actions?: React.ReactNode;
};

function AppNavbar({ appName, actions }: AppNavbarProps) {
  const { theme, setTheme } = useTheme();
  const { language, toggleLanguage } = useLanguagePreference();
  const messages = useAccessibilityMessages();
  const isDark = theme === "dark";

  return (
    <TooltipProvider>
      <nav className="relative z-50 border-b bg-background/95 px-3 py-3 text-foreground backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/Responsive-logo-light-mode.svg"
              alt="Maharaja"
              className="size-8 shrink-0 dark:hidden"
            />
            <img
              src="/Responsive-logo-dark-mode.svg"
              alt="Maharaja"
              className="hidden size-8 shrink-0 dark:block"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Maharaja</p>
              <p className="truncate text-xs text-muted-foreground">
                {appName}
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 sm:flex">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={isDark ? messages.switchToLightMode : messages.switchToDarkMode}
                  size="icon"
                  variant="ghost"
                  onClick={() => setTheme(isDark ? "light" : "dark")}
                >
                  {isDark ? <SunIcon /> : <MoonIcon />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isDark ? messages.lightMode : messages.darkMode}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={
                    language === "ar" ? messages.switchToEnglish : messages.switchToArabic
                  }
                  className="h-11 w-auto min-w-11 rounded-sm px-3"
                  size="icon"
                  variant="ghost"
                  onClick={toggleLanguage}
                >
                  <span className="inline-flex items-center gap-1 text-xs font-semibold">
                    <LanguagesIcon className="size-4" />
                    {language === "ar" ? "AR" : "EN"}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {language === "ar" ? messages.english : messages.arabic}
              </TooltipContent>
            </Tooltip>
            {actions}
          </div>
          <details className="group relative sm:hidden">
            <summary aria-label="Open navigation menu" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              <MenuIcon className="size-5" />
            </summary>
            <div className="absolute end-0 top-full z-50 mt-2 flex min-w-52 flex-col gap-1 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
              <Button variant="ghost" className="justify-start rounded-sm" onClick={() => setTheme(isDark ? "light" : "dark")}>
                {isDark ? <SunIcon /> : <MoonIcon />}
                {isDark ? messages.lightMode : messages.darkMode}
              </Button>
              <Button variant="ghost" className="justify-start rounded-sm" onClick={toggleLanguage}>
                <LanguagesIcon />
                {language === "ar" ? messages.english : messages.arabic}
              </Button>
              {actions && <div className="w-full border-t pt-1">{actions}</div>}
            </div>
          </details>
        </div>
      </nav>
    </TooltipProvider>
  );
}

export { AppNavbar };
export type { AppNavbarProps };
