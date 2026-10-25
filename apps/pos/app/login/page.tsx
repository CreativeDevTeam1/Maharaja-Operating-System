"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { LoginPage } from "@maharaja/auth";

export default function PosLoginPage() {
  const router = useRouter();
  const next = useSearchParams().get("next");

  return (
    <LoginPage
      tagline={{ en: "Point of Sale", ar: "نقاط البيع" }}
      description={{ en: "Fast, reliable service at every outlet", ar: "خدمة سريعة وموثوقة في كل منفذ" }}
      footer={{ en: "Maharaja POS", ar: "نقاط بيع مهراجا" }}
      onSuccess={() => router.replace(next?.startsWith("/") ? next : "/preview")}
    />
  );
}
