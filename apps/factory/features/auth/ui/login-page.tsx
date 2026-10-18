"use client";

import { LoginPage as SharedLoginPage } from "@maharaja/auth";
import type { LoginBrand } from "@maharaja/ui";
import { localizeValidationMessage } from "@/lib";

const brand: Record<"en" | "ar", LoginBrand> = {
  en: {
    tagline: "Factory Operating System",
    sub: "Precision management for every production layer",
    footer: "Maharaja Factory OS",
    emailPlaceholder: "admin or name@maharaja.com",
  },
  ar: {
    tagline: "نظام إدارة المصنع",
    sub: "إدارة دقيقة لكل طبقة إنتاجية",
    footer: "نظام مصنع مهراجا",
    emailPlaceholder: "name@maharaja.com",
  },
};

export function LoginPage() {
  return (
    <SharedLoginPage
      brand={brand}
      defaultRedirect="/dashboard"
      localizeMessage={localizeValidationMessage}
    />
  );
}
