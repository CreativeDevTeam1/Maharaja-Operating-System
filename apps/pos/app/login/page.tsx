import type { Metadata } from "next";
import { LoginPage } from "@maharaja/auth";

export const metadata: Metadata = { title: "Sign in — Maharaja POS" };

const brand = {
  en: {
    tagline: "Point of Sale",
    sub: "Fast, reliable ordering for every branch",
    footer: "Maharaja POS",
    emailPlaceholder: "name@maharaja.com",
  },
  ar: {
    tagline: "نقطة البيع",
    sub: "طلبات سريعة وموثوقة لكل فرع",
    footer: "نقطة بيع مهراجا",
    emailPlaceholder: "name@maharaja.com",
  },
};

export default function Page() {
  return <LoginPage brand={brand} defaultRedirect="/preview" />;
}
