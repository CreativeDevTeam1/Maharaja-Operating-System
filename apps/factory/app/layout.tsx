import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono, Cairo } from "next/font/google";
import { AppPreferencesProvider, AppToaster, ThemeProvider, DirectionProvider } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { FactoryProviders } from "../providers/factory-providers";
import "@maharaja/ui/globals.css";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-arabic",
});

export const metadata: Metadata = {
  title: "Maharaja Factory",
  description: "Factory Operating System for Maharaja"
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
      className={cn(theme, "font-sans", geist.variable, geistMono.variable, cairo.variable)}
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <ThemeProvider initialTheme={theme}>
          <AppPreferencesProvider initialLanguage={lang}>
            <DirectionProvider dir={dir}>
              <FactoryProviders>
                <AppToaster />
                {children}
              </FactoryProviders>
            </DirectionProvider>
          </AppPreferencesProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
