"use client"

import * as React from "react"
import Image from "next/image"
import { Eye, EyeOff, Sun, Moon } from "lucide-react"
import {
  Button,
  Label,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Spinner,
  useLanguagePreference,
  useTheme,
} from "@maharaja/ui"

const copy = {
  en: {
    tagline: "Factory Operating System",
    sub: "Precision management for every production layer",
    welcome: "Welcome back",
    desc: "Sign in to your account to continue",
    email: "Email",
    emailPlaceholder: "name@maharaja.com",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    forgot: "Forgot password?",
    submit: "Sign in",
    signing: "Signing in…",
  },
  ar: {
    tagline: "نظام إدارة المصنع",
    sub: "إدارة دقيقة لكل طبقة إنتاجية",
    welcome: "مرحباً بعودتك",
    desc: "سجّل دخولك للمتابعة",
    email: "البريد الإلكتروني",
    emailPlaceholder: "name@maharaja.com",
    password: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة المرور",
    forgot: "نسيت كلمة المرور؟",
    submit: "تسجيل الدخول",
    signing: "جارٍ تسجيل الدخول…",
  },
}

export default function LoginPage() {
  const { language, toggleLanguage } = useLanguagePreference()
  const { theme, toggleTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)

  React.useEffect(() => setMounted(true), [])

  const isRtl = language === "ar"
  const t = isRtl ? copy.ar : copy.en
  const logoSrc = mounted && theme === "dark"
    ? "/Responsive-logo-dark-mode.svg"
    : "/Responsive-logo-light-mode.svg"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 1200))
    console.log({ email, password })
    setIsLoading(false)
  }

  return (
    <div className="relative flex min-h-screen flex-col md:flex-row">
      {/* Top-right controls */}
      <div className="absolute end-4 top-4 z-10 flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-full bg-background/60 backdrop-blur-sm border border-border/40 text-foreground hover:bg-background/80"
          onClick={toggleLanguage}
          aria-label="Toggle language"
        >
          <span className="text-xs font-semibold">{isRtl ? "EN" : "ع"}</span>
        </Button>
        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-full bg-background/60 backdrop-blur-sm border border-border/40 text-foreground hover:bg-background/80"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        )}
      </div>

      {/* Left branding panel */}
      <div className="relative hidden md:flex md:w-[45%] lg:w-[40%] flex-col items-center justify-center overflow-hidden bg-sidebar px-12 py-16">
        {/* Geometric background pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `
              repeating-linear-gradient(0deg, transparent, transparent 39px, currentColor 39px, currentColor 40px),
              repeating-linear-gradient(90deg, transparent, transparent 39px, currentColor 39px, currentColor 40px)
            `,
          }}
        />
        {/* Radial glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(241,91,42,0.12)_0%,transparent_65%)]" />
        {/* Bottom fade */}
        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-sidebar to-transparent" />

        <div className="relative z-10 flex flex-col items-center text-center gap-8">
          {/* Logo */}
          <div className="flex items-center justify-center size-24 rounded-2xl bg-[rgb(241,91,42)]/15 ring-1 ring-[rgb(241,91,42)]/30 backdrop-blur-sm shadow-2xl">
            <Image
              src={logoSrc}
              alt="Maharaja"
              width={56}
              height={56}
              className="drop-shadow-lg"
            />
          </div>

          {/* Brand text */}
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-sidebar-foreground lg:text-3xl">
              Maharaja
            </h1>
            <p className="text-base font-medium text-sidebar-foreground/80">
              {t.tagline}
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-sidebar-foreground/50">
              {t.sub}
            </p>
          </div>

        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background px-4 py-16 sm:px-8">
        {/* Mobile logo */}
        <div className="mb-8 flex flex-col items-center gap-3 md:hidden">
          <div className="flex items-center justify-center size-16 rounded-xl bg-[rgb(241,91,42)]/15 ring-1 ring-[rgb(241,91,42)]/30 shadow">
            <Image
              src={logoSrc}
              alt="Maharaja"
              width={40}
              height={40}
            />
          </div>
          <p className="text-sm font-medium text-muted-foreground">{t.tagline}</p>
        </div>

        {/* Form card */}
        <div className="w-full max-w-sm rounded-2xl border border-border/60 bg-card shadow-xl shadow-black/5 dark:shadow-black/30">
          {/* Card header */}
          <div className="border-b border-border/40 px-8 py-6">
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center justify-center size-10 rounded-lg bg-[rgb(241,91,42)]/15 ring-1 ring-[rgb(241,91,42)]/30">
                <Image
                  src={logoSrc}
                  alt="Maharaja"
                  width={24}
                  height={24}
                />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">{t.welcome}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{t.desc}</p>
              </div>
            </div>
          </div>

          {/* Form body */}
          <form onSubmit={handleSubmit} className="space-y-5 px-8 py-7">
            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email">{t.email}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={isLoading}
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t.password}</Label>
                <button
                  type="button"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {t.forgot}
                </button>
              </div>
              <InputGroup>
                <InputGroupInput
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  disabled={isLoading}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </div>

            {/* Submit */}
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Spinner className="size-4" />
                  {t.signing}
                </span>
              ) : (
                t.submit
              )}
            </Button>
          </form>

          {/* Card footer */}
          <div className="border-t border-border/40 px-8 py-4">
            <p className="text-center text-xs text-muted-foreground/60">
              Maharaja Factory OS · {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
