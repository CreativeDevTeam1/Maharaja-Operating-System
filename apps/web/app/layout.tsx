import type { Metadata } from "next";
import { Cairo, Noto_Sans } from "next/font/google";
import { cookies } from "next/headers";

import { CartSheetProvider } from "@/components/cart-sheet-provider";
import { LANGUAGE_COOKIE, languageDir, parseWebLanguage } from "@/lib/language";

import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic"],
  variable: "--font-cairo",
  display: "swap",
});

const notoSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-noto-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Maharaja",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const language = parseWebLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const dir = languageDir(language);

  return (
    <html
      lang={language}
      dir={dir}
      className={`${cairo.variable} ${notoSans.variable}`}
    >
      <body>
        <CartSheetProvider language={language}>{children}</CartSheetProvider>
      </body>
    </html>
  );
}