"use client";

import * as React from "react";
import { LanguagesIcon, MoonIcon, SunIcon } from "lucide-react";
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
  /** App-specific controls shown before the theme and language buttons, e.g. an outlet picker. */
  actions?: React.ReactNode;
};

function AppNavbar({ appName, actions }: AppNavbarProps) {
  const { theme, setTheme } = useTheme();
  const { language, toggleLanguage } = useLanguagePreference();
  const messages = useAccessibilityMessages();
  const isDark = theme === "dark";

  return (
    <TooltipProvider>
      <nav className="border-b bg-background/95 px-3 py-3 text-foreground backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6">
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

          <div className="flex items-center gap-1.5">
            {actions}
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
          </div>
        </div>
      </nav>
    </TooltipProvider>
  );
}

export { AppNavbar };
export type { AppNavbarProps };
