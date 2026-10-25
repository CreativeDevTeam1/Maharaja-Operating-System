"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { LoginPage as SharedLoginPage } from "@maharaja/auth";

export function LoginPage() {
  const router = useRouter();
  const nextPath = useSearchParams().get("next");

  return (
    <SharedLoginPage
      tagline={{ en: "Factory Operating System", ar: "نظام إدارة المصنع" }}
      description={{ en: "Precision management for every production layer", ar: "إدارة دقيقة لكل طبقة إنتاجية" }}
      footer={{ en: "Maharaja Factory OS", ar: "نظام مصنع مهراجا" }}
      // If redirected here from a protected page, honour the next param.
      // Otherwise every persona enters through the main dashboard.
      onSuccess={() => router.replace(nextPath?.startsWith("/") ? nextPath : "/dashboard")}
    />
  );
}
