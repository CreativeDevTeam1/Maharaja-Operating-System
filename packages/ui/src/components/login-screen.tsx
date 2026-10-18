"use client";

import * as React from "react";
import { EyeIcon, EyeOffIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button } from "#components/button";
import { Field, FieldError, FieldLabel } from "#components/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "#components/input-group";
import { NotificationEffect } from "#components/toast";
import { useLanguagePreference } from "#providers/app-preferences-provider";
import { useTheme } from "#providers/theme-provider";

type LoginLanguage = "en" | "ar";

/** App-specific copy. Everything else on the screen is shared by Factory, Finance and POS. */
export type LoginBrand = {
  tagline: string;
  sub: string;
  footer: string;
  emailPlaceholder: string;
};

export type LoginScreenValues = { email: string; password: string };
export type LoginScreenErrors = Partial<Record<keyof LoginScreenValues | "form", string>>;

export type LoginScreenProps = {
  brand: Record<LoginLanguage, LoginBrand>;
  values: LoginScreenValues;
  errors: LoginScreenErrors;
  isSubmitting: boolean;
  sessionExpired?: boolean;
  onFieldChange: (field: keyof LoginScreenValues, value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  /** Translate a message that came from validation or the server. Defaults to the built-in login messages. */
  localizeMessage?: (message: string, language: LoginLanguage) => string;
};

const copy = {
  en: {
    welcome: "Welcome back",
    desc: "Sign in to your account to continue",
    email: "Username or email",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    submit: "Sign in",
    signing: "Signing in",
    toggleLanguage: "Toggle language",
    toggleTheme: "Toggle theme",
    showPassword: "Show password",
    hidePassword: "Hide password",
    sessionExpired: "Your session expired. Please sign in again to continue.",
  },
  ar: {
    welcome: "مرحبا بعودتك",
    desc: "سجل دخولك للمتابعة",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة المرور",
    submit: "تسجيل الدخول",
    signing: "جار تسجيل الدخول",
    toggleLanguage: "تبديل اللغة",
    toggleTheme: "تبديل المظهر",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    sessionExpired: "انتهت جلستك. يرجى تسجيل الدخول مرة أخرى للمتابعة.",
  },
} as const;

const messagesAr: Record<string, string> = {
  "Username or email is required.": "اسم المستخدم أو البريد الإلكتروني مطلوب.",
  "Password is required.": "كلمة المرور مطلوبة.",
  "Password must be at least 8 characters.": "يجب ألا تقل كلمة المرور عن 8 أحرف.",
  "Invalid email or password.": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  "Unable to sign in. Try again.": "تعذر تسجيل الدخول. حاول مرة أخرى.",
};

function defaultLocalize(message: string, language: LoginLanguage) {
  return language === "ar" ? (messagesAr[message] ?? message) : message;
}

function ResponsiveLogo({ size }: { size: number }) {
  return (
    <>
      <img
        src="/Responsive-logo-light-mode.svg"
        alt="Maharaja"
        width={size}
        height={size}
        className="drop-shadow-lg dark:hidden"
      />
      <img
        src="/Responsive-logo-dark-mode.svg"
        alt="Maharaja"
        width={size}
        height={size}
        className="hidden drop-shadow-lg dark:block"
      />
    </>
  );
}

/**
 * The one sign-in screen for every Maharaja app.
 *
 * Presentational only: the app (or `LoginPage` in `@maharaja/auth`) owns form
 * state and the sign-in call, so this stays free of auth and API code.
 */
function LoginScreen({
  brand,
  values,
  errors,
  isSubmitting,
  sessionExpired = false,
  onFieldChange,
  onSubmit,
  localizeMessage = defaultLocalize,
}: LoginScreenProps) {
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage } = useLanguagePreference();
  const [showPassword, setShowPassword] = React.useState(false);

  const isRtl = language === "ar";
  const lang: LoginLanguage = isRtl ? "ar" : "en";
  const t = { ...copy[lang], ...brand[lang] };
  const localize = (message?: string) => (message ? localizeMessage(message, lang) : undefined);
  const formError = localize(errors.form);
  const emailError = localize(errors.email);
  const passwordError = localize(errors.password);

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
          <span className="text-xs font-semibold">{isRtl ? "EN" : "ع"}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 rounded-full border border-border/40 bg-background/60 text-foreground backdrop-blur-sm hover:bg-background/80"
          onClick={toggleTheme}
          aria-label={t.toggleTheme}
        >
          {theme === "dark" ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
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

          <form onSubmit={onSubmit} className="space-y-5 px-8 py-7" noValidate>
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
                  value={values.email}
                  onChange={(event) => onFieldChange("email", event.target.value)}
                  placeholder={t.emailPlaceholder}
                  autoComplete="email"
                  aria-invalid={Boolean(emailError)}
                  disabled={isSubmitting}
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
                  value={values.password}
                  onChange={(event) => onFieldChange("password", event.target.value)}
                  placeholder={t.passwordPlaceholder}
                  autoComplete="current-password"
                  aria-invalid={Boolean(passwordError)}
                  disabled={isSubmitting}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    disabled={isSubmitting}
                  >
                    {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldError>{passwordError}</FieldError>
            </Field>

            <Button type="submit" className="w-full" loading={isSubmitting} loadingText={t.signing}>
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

export { LoginScreen };
