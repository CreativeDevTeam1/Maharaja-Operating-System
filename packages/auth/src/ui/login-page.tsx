"use client";

import * as React from "react";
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
import { isAuthError } from "../domain/errors";
import type { AuthSession } from "../domain/types";
import { useSession } from "../session/auth-session-provider";
import { BrowserSessionStorage } from "../session/browser-session-storage";

type Localized = { en: string; ar: string };

export type LoginPageProps = {
  /** Which system this is, e.g. "Factory Operating System". */
  tagline: Localized;
  description: Localized;
  footer: Localized;
  onSuccess(session: AuthSession): void;
};

type Errors = Partial<Record<"email" | "password" | "form", string>>;

const SESSION_EXPIRED_KEY = "maharaja_session_expired";

const copy = {
  en: {
    welcome: "Welcome back",
    desc: "Sign in to your account to continue",
    email: "Username or email",
    emailPlaceholder: "admin or name@maharaja.com",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    submit: "Sign in",
    signing: "Signing in",
    toggleLanguage: "Toggle language",
    toggleTheme: "Toggle theme",
    showPassword: "Show password",
    hidePassword: "Hide password",
    sessionExpired: "Your session expired. Please sign in again to continue.",
    emailRequired: "Username or email is required.",
    passwordRequired: "Password is required.",
    passwordShort: "Password must be at least 8 characters.",
    invalid: "Invalid username or password.",
    generic: "Unable to sign in. Try again.",
  },
  ar: {
    welcome: "مرحبا بعودتك",
    desc: "سجل دخولك للمتابعة",
    email: "اسم المستخدم أو البريد الإلكتروني",
    emailPlaceholder: "admin أو name@maharaja.com",
    password: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة المرور",
    submit: "تسجيل الدخول",
    signing: "جار تسجيل الدخول",
    toggleLanguage: "تبديل اللغة",
    toggleTheme: "تبديل المظهر",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    sessionExpired: "انتهت جلستك. يرجى تسجيل الدخول مرة أخرى للمتابعة.",
    emailRequired: "اسم المستخدم أو البريد الإلكتروني مطلوب.",
    passwordRequired: "كلمة المرور مطلوبة.",
    passwordShort: "يجب ألا تقل كلمة المرور عن 8 أحرف.",
    invalid: "اسم المستخدم أو كلمة المرور غير صحيحة.",
    generic: "تعذر تسجيل الدخول. حاول مرة أخرى.",
  },
} as const;

// Every app serves these two files from its own /public.
function ResponsiveLogo({ size }: { size: number }) {
  return (
    <>
      <img src="/Responsive-logo-light-mode.svg" alt="Maharaja" width={size} height={size} className="drop-shadow-lg dark:hidden" />
      <img src="/Responsive-logo-dark-mode.svg" alt="Maharaja" width={size} height={size} className="hidden drop-shadow-lg dark:block" />
    </>
  );
}

/** The one sign-in screen every Maharaja app renders. Needs an AuthSessionProvider above it. */
export function LoginPage({ tagline, description, footer, onSuccess }: LoginPageProps) {
  const { login } = useSession();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage } = useLanguagePreference();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [sessionExpired] = React.useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(SESSION_EXPIRED_KEY) === "1",
  );

  // Landing on the sign-in screen ends whatever session was left behind.
  React.useEffect(() => {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    new BrowserSessionStorage().clear();
  }, []);

  const isRtl = language === "ar";
  const t = isRtl ? copy.ar : copy.en;
  const lang = isRtl ? "ar" : "en";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const found: Errors = {
      email: email.trim() ? undefined : t.emailRequired,
      password: !password ? t.passwordRequired : password.length < 8 ? t.passwordShort : undefined,
    };
    if (found.email || found.password) return setErrors(found);

    setErrors({});
    setIsSubmitting(true);
    try {
      onSuccess(await login({ email: email.trim(), password }));
    } catch (error) {
      if (isAuthError(error) && error.code === "INVALID_CREDENTIALS") {
        setErrors({ email: t.invalid, password: t.invalid });
      } else {
        setErrors({ form: t.generic });
      }
      setIsSubmitting(false);
    }
  }

  function update(setter: (value: string) => void) {
    return (event: React.ChangeEvent<HTMLInputElement>) => {
      setter(event.target.value);
      setErrors({});
    };
  }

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
            <p className="text-base font-medium text-sidebar-foreground/80">{tagline[lang]}</p>
            <p className="max-w-xs text-sm leading-relaxed text-sidebar-foreground/50">{description[lang]}</p>
          </div>
        </div>
      </section>

      <section className="flex flex-1 flex-col items-center justify-center px-4 py-16 sm:px-8">
        <div className="mb-8 flex flex-col items-center gap-3 md:hidden">
          <div className="flex size-16 items-center justify-center rounded-xl bg-primary/15 shadow ring-1 ring-primary/30">
            <ResponsiveLogo size={40} />
          </div>
          <p className="text-sm font-medium text-muted-foreground">{tagline[lang]}</p>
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

          <form onSubmit={submit} className="space-y-5 px-8 py-7" noValidate>
            <NotificationEffect
              active={sessionExpired}
              id="login-session-expired"
              variant="error"
              description={t.sessionExpired}
              testId="login-session-expired"
            />
            <NotificationEffect
              active={Boolean(errors.form)}
              id="login-form-error"
              variant="error"
              description={errors.form}
              testId="login-form-error"
            />

            <Field>
              <FieldLabel htmlFor="email">{t.email}</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="email"
                  type="text"
                  value={email}
                  onChange={update(setEmail)}
                  placeholder={t.emailPlaceholder}
                  autoComplete="username"
                  aria-invalid={Boolean(errors.email)}
                  disabled={isSubmitting}
                />
              </InputGroup>
              <FieldError>{errors.email}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="password">{t.password}</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={update(setPassword)}
                  placeholder={t.passwordPlaceholder}
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  disabled={isSubmitting}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    disabled={isSubmitting}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldError>{errors.password}</FieldError>
            </Field>

            <Button type="submit" className="w-full" loading={isSubmitting} loadingText={t.signing}>
              {t.submit}
            </Button>
          </form>

          <div className="border-t border-border/40 px-8 py-4">
            <p className="text-center text-xs text-muted-foreground">
              {footer[lang]} &middot; {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
