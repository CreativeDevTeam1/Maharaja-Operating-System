"use client";

import * as React from "react";
import { LanguagesIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@maharaja/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@maharaja/ui/components/tooltip";
import { useLanguagePreference } from "@maharaja/ui/providers/app-preferences-provider";

type AppNavbarProps = {
  appName: string;
};

function AppNavbar({ appName }: AppNavbarProps) {
  const { theme, setTheme } = useTheme();
  const { language, toggleLanguage } = useLanguagePreference();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && theme === "dark";

  return (
    <TooltipProvider>
      <nav className="border-b bg-background/95 px-6 py-3 text-foreground backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
              M
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Maharaja</p>
              <p className="truncate text-xs text-muted-foreground">
                {appName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                  size="icon"
                  variant="ghost"
                  onClick={() => setTheme(isDark ? "light" : "dark")}
                >
                  {isDark ? <SunIcon /> : <MoonIcon />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isDark ? "Light mode" : "Dark mode"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={
                    language === "ar" ? "Switch to English" : "Switch to Arabic"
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
                {language === "ar" ? "English" : "Arabic"}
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
