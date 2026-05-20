import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AppPreferencesProvider } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import "@maharaja/ui/globals.css";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Maharaja Factory",
  description: "Factory Operating System for Maharaja"
};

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
      <body>
        <AppPreferencesProvider>{children}</AppPreferencesProvider>
      </body>
    </html>
  );
}
