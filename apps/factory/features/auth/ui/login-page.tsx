"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  NotificationEffect,
  useLanguagePreference,
  useTheme,
} from "@maharaja/ui";
import {
  AUTH_ACCESS_TOKEN_STORAGE_KEY,
  AUTH_REFRESH_TOKEN_STORAGE_KEY,
  clearSessionCookie,
} from "@maharaja/auth";
import { localizeValidationMessage } from "@/lib";
import { useLoginForm } from "../application/use-login-form";

const copy = {
  en: {
    tagline: "Factory Operating System",
    sub: "Precision management for every production layer",
    welcome: "Welcome back",
    desc: "Sign in to your account to continue",
    email: "Username or email",
    emailPlaceholder: "admin or name@maharaja.com",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    submit: "Sign in",
    signing: "Signing in",
    footer: "Maharaja Factory OS",
    toggleLanguage: "Toggle language",
    toggleTheme: "Toggle theme",
    showPassword: "Show password",
    hidePassword: "Hide password",
    sessionExpired: "Your session expired. Please sign in again to continue.",
  },
  ar: {
    tagline: "\u0646\u0638\u0627\u0645 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u0635\u0646\u0639",
    sub: "\u0625\u062f\u0627\u0631\u0629 \u062f\u0642\u064a\u0642\u0629 \u0644\u0643\u0644 \u0637\u0628\u0642\u0629 \u0625\u0646\u062a\u0627\u062c\u064a\u0629",
    welcome: "\u0645\u0631\u062d\u0628\u0627 \u0628\u0639\u0648\u062f\u062a\u0643",
    desc: "\u0633\u062c\u0644 \u062f\u062e\u0648\u0644\u0643 \u0644\u0644\u0645\u062a\u0627\u0628\u0639\u0629",
    email: "\u0627\u0644\u0628\u0631\u064a\u062f \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a",
    emailPlaceholder: "name@maharaja.com",
    password: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
    passwordPlaceholder: "\u0623\u062f\u062e\u0644 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
    submit: "\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644",
    signing: "\u062c\u0627\u0631 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644",
    footer: "\u0646\u0638\u0627\u0645 \u0645\u0635\u0646\u0639 \u0645\u0647\u0631\u0627\u062c\u0627",
    toggleLanguage: "\u062a\u0628\u062f\u064a\u0644 \u0627\u0644\u0644\u063a\u0629",
    toggleTheme: "\u062a\u0628\u062f\u064a\u0644 \u0627\u0644\u0645\u0638\u0647\u0631",
    showPassword: "\u0625\u0638\u0647\u0627\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
    hidePassword: "\u0625\u062e\u0641\u0627\u0621 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
    sessionExpired: "\u0627\u0646\u062a\u0647\u062a \u062c\u0644\u0633\u062a\u0643. \u064a\u0631\u062c\u0649 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649 \u0644\u0644\u0645\u062a\u0627\u0628\u0639\u0629.",
  },
} as const;

function ResponsiveLogo({ size }: { size: number }) {
  return (
    <>
      <Image
        src="/Responsive-logo-light-mode.svg"
        alt="Maharaja"
        width={size}
        height={size}
        priority
        className="drop-shadow-lg dark:hidden"
      />
      <Image
        src="/Responsive-logo-dark-mode.svg"
        alt="Maharaja"
        width={size}
        height={size}
        priority
        className="hidden drop-shadow-lg dark:block"
      />
    </>
  );
}

export function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage } = useLanguagePreference();
  const [showPassword, setShowPassword] = React.useState(false);
  const [sessionExpired] = React.useState(
    () =>
      typeof window !== "undefined" &&
      sessionStorage.getItem("maharaja_session_expired") === "1",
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
    onSuccess: (role) => {
      // If redirected here from a protected page, honour the next param.
      // Otherwise send each role to their natural home page.
      if (nextPath?.startsWith("/")) {
        router.replace(nextPath);
        return;
      }
      const home =
        role === "kitchen_manager" ? "/dashboard/kitchen"
        : "/dashboard";
      router.replace(home);
    },
  });

  const isRtl = language === "ar";
  const t = isRtl ? copy.ar : copy.en;
  const formError = form.errors.form ? localizeValidationMessage(form.errors.form, language) : undefined;
  const emailError = form.errors.email ? localizeValidationMessage(form.errors.email, language) : undefined;
  const passwordError = form.errors.password ? localizeValidationMessage(form.errors.password, language) : undefined;

  return (
    <main className="relative flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <div className="absolute end-4 top-4 z-10 flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 rounded-full border border-border/40 bg-background/60 text-foreground backdrop-blur-sm hover:bg-background/80"
          onClick={toggleLanguage}
          aria-label={t.toggleLanguage}
        >
          <span className="text-xs font-semibold">{isRtl ? "EN" : "\u0639"}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 rounded-full border border-border/40 bg-background/60 text-foreground backdrop-blur-sm hover:bg-background/80"
          onClick={toggleTheme}
          aria-label={t.toggleTheme}
        >
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </div>

      <section className="relative hidden flex-col items-center justify-center overflow-hidden bg-sidebar px-12 py-16 md:flex md:w-[45%] lg:w-[40%]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 39px, currentColor 39px, currentColor 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, currentColor 39px, currentColor 40px)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--brand-glow)_0%,transparent_65%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-sidebar to-transparent" />

        <div className="relative z-10 flex flex-col items-center gap-8 text-center">
          <div className="flex size-24 items-center justify-center rounded-2xl bg-primary/15 shadow-2xl ring-1 ring-primary/30 backdrop-blur-sm">
            <ResponsiveLogo size={56} />
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-normal text-sidebar-foreground lg:text-3xl">
              Maharaja
            </h1>
            <p className="text-base font-medium text-sidebar-foreground/80">{t.tagline}</p>
            <p className="max-w-xs text-sm leading-relaxed text-sidebar-foreground/50">{t.sub}</p>
          </div>
        </div>
      </section>

      <section className="flex flex-1 flex-col items-center justify-center px-4 py-16 sm:px-8">
        <div className="mb-8 flex flex-col items-center gap-3 md:hidden">
          <div className="flex size-16 items-center justify-center rounded-xl bg-primary/15 shadow ring-1 ring-primary/30">
            <ResponsiveLogo size={40} />
          </div>
          <p className="text-sm font-medium text-muted-foreground">{t.tagline}</p>
        </div>

        <div className="w-full max-w-sm rounded-2xl border border-border/60 bg-card shadow-xl shadow-black/5 dark:shadow-black/30">
          <div className="border-b border-border/40 px-8 py-6">
            <div className="flex items-center gap-3">
              <div className="hidden size-10 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/30 md:flex">
                <ResponsiveLogo size={24} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">{t.welcome}</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{t.desc}</p>
              </div>
            </div>
          </div>

          <form onSubmit={form.submit} className="space-y-5 px-8 py-7" noValidate>
            <NotificationEffect
              active={sessionExpired}
              id="login-session-expired"
              variant="error"
              description={t.sessionExpired}
              testId="login-session-expired"
            />
            <NotificationEffect
              active={Boolean(formError)}
              id="login-form-error"
              variant="error"
              description={formError}
              testId="login-form-error"
            />

            <Field>
              <FieldLabel htmlFor="email">{t.email}</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="email"
                  type="text"
                  value={form.values.email}
                  onChange={(event) => form.updateField("email", event.target.value)}
                  placeholder={t.emailPlaceholder}
                  autoComplete="email"
                  aria-invalid={Boolean(emailError)}
                  disabled={form.isSubmitting}
                />
              </InputGroup>
              <FieldError>{emailError}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="password">{t.password}</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={form.values.password}
                  onChange={(event) => form.updateField("password", event.target.value)}
                  placeholder={t.passwordPlaceholder}
                  autoComplete="current-password"
                  aria-invalid={Boolean(passwordError)}
                  disabled={form.isSubmitting}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    disabled={form.isSubmitting}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldError>{passwordError}</FieldError>
            </Field>

            <Button type="submit" className="w-full" loading={form.isSubmitting} loadingText={t.signing}>
              {t.submit}
            </Button>
          </form>

          <div className="border-t border-border/40 px-8 py-4">
            <p className="text-center text-xs text-muted-foreground">
              {t.footer} &middot; {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
