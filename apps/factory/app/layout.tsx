import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AppPreferencesProvider, AppToaster, ThemeProvider, SyncedDirectionProvider } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { FactoryProviders } from "../providers/factory-providers";
import "@maharaja/ui/globals.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maharaja Factory",
  description: "Factory Operating System for Maharaja",
  icons: {
    icon: [
      {
        url: "/Responsive-logo-light-mode.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/Responsive-logo-dark-mode.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: dark)",
      },
    ],
  },
};

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const store = await cookies();
  const themeCookie = store.get("maharaja-theme")?.value;
  const langCookie = store.get("maharaja-language")?.value;

  const theme = themeCookie === "dark" ? "dark" : "light";
  const lang = langCookie === "ar" ? "ar" : "en";
  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={lang}
      dir={dir}
      className={cn(theme, "font-sans")}
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <ThemeProvider initialTheme={theme}>
          <AppPreferencesProvider initialLanguage={lang}>
            <SyncedDirectionProvider>
              <FactoryProviders>
                <AppToaster />
                {children}
              </FactoryProviders>
            </SyncedDirectionProvider>
          </AppPreferencesProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
