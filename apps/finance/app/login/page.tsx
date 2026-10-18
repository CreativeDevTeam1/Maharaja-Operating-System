import type { Metadata } from "next";
import { LoginPage } from "@maharaja/auth";

export const metadata: Metadata = { title: "Sign in — Maharaja Finance" };

const brand = {
  en: {
    tagline: "Finance",
    sub: "Reporting and approvals in one place",
    footer: "Maharaja Finance",
    emailPlaceholder: "name@maharaja.com",
  },
  ar: {
    tagline: "المالية",
    sub: "التقارير والموافقات في مكان واحد",
    footer: "مالية مهراجا",
    emailPlaceholder: "name@maharaja.com",
  },
};

export default function Page() {
  return <LoginPage brand={brand} defaultRedirect="/" />;
}
