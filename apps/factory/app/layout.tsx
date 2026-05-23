import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AppPreferencesProvider, ThemeProvider } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import "@maharaja/ui/globals.css";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Maharaja Factory",
  description: "Factory Operating System for Maharaja"
};

const themeInitScript = `
try {
  var t = localStorage.getItem("maharaja-theme");
  var l = localStorage.getItem("maharaja-language");
  var root = document.documentElement;
  if (t === "dark" || t === "light") {
    root.classList.add(t);
    root.style.colorScheme = t;
  } else {
    root.classList.add("light");
    root.style.colorScheme = "light";
  }
  if (l === "ar") {
    root.lang = "ar";
    root.dir = "rtl";
  }
} catch (e) {}
`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={cn("font-sans", geist.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <AppPreferencesProvider>{children}</AppPreferencesProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
