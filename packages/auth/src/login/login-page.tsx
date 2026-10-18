"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoginScreen, type LoginBrand, type LoginScreenProps } from "@maharaja/ui";
import { AUTH_ACCESS_TOKEN_STORAGE_KEY, AUTH_REFRESH_TOKEN_STORAGE_KEY, clearSessionCookie } from "../session/cookies";
import { useLoginForm } from "./use-login-form";

export type LoginPageProps = {
  brand: Record<"en" | "ar", LoginBrand>;
  /** Where to go after sign-in when the visitor was not sent here from a protected page. */
  defaultRedirect: string;
  localizeMessage?: LoginScreenProps["localizeMessage"];
};

/**
 * Sign-in page shared by Factory, Finance and POS: clears any stale session on
 * arrival, runs the sign-in call through the app's `AuthSessionProvider`, then
 * honours `?next=` or falls back to `defaultRedirect`.
 */
export function LoginPage({ brand, defaultRedirect, localizeMessage }: LoginPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sessionExpired] = React.useState(
    () => typeof window !== "undefined" && sessionStorage.getItem("maharaja_session_expired") === "1",
  );
  const nextPath = searchParams.get("next");

  React.useEffect(() => {
    sessionStorage.removeItem("maharaja_session_expired");
    sessionStorage.removeItem("maharaja_auth_session_payload");
    sessionStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY);
    localStorage.removeItem("maharaja_auth_session_payload");
    localStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY);
    clearSessionCookie();
  }, []);

  const form = useLoginForm({
    onSuccess: () => {
      router.replace(nextPath?.startsWith("/") ? nextPath : defaultRedirect);
    },
  });

  return (
    <LoginScreen
      brand={brand}
      values={form.values}
      errors={form.errors}
      isSubmitting={form.isSubmitting}
      sessionExpired={sessionExpired}
      onFieldChange={form.updateField}
      onSubmit={form.submit}
      localizeMessage={localizeMessage}
    />
  );
}
