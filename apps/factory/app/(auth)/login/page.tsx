import type { Metadata } from "next";
import { LoginPage } from "../../../features/auth/ui/login-page";

export const metadata: Metadata = {
  title: "Sign in — Maharaja Factory OS",
};

export default function Page() {
  return <LoginPage />;
}
