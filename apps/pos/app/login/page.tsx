"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { InvalidCredentialsError, useSession } from "@maharaja/auth";
import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@maharaja/ui";
import { touch } from "@/lib/touch";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

export default function PosLoginPage() {
  const { t } = usePosTranslation();
  const { login } = useSession();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [show, setShow] = React.useState(false);
  const [errors, setErrors] = React.useState<{
    email?: string;
    password?: string;
    form?: string;
  }>({});
  const [busy, setBusy] = React.useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      email: email.trim() ? undefined : t("login.error.email"),
      password: password ? undefined : t("login.error.password"),
    };
    if (found.email || found.password) return setErrors(found);
    setErrors({});
    setBusy(true);
    try {
      await login({ email: email.trim(), password });
      router.replace(next?.startsWith("/") ? next : "/preview");
    } catch (error) {
      setErrors({
        form:
          error instanceof InvalidCredentialsError
            ? t("login.error.invalid")
            : error instanceof Error && error.message
              ? error.message
              : t("login.error.generic"),
      });
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("login.title")} />
      <div className="mx-auto flex max-w-sm flex-col px-4 py-16">
        <div className="rounded-2xl border border-border/60 bg-card p-8 shadow-xl shadow-black/5">
          <h1 className="!text-lg !leading-normal font-semibold">
            {t("login.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("login.subtitle")}</p>

          <form onSubmit={submit} noValidate className="mt-6 space-y-5">
            {errors.form ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/[0.05] p-3 text-sm text-destructive"
              >
                {errors.form}
              </p>
            ) : null}
            <Field>
              <FieldLabel htmlFor="email">{t("login.email")}</FieldLabel>
              <InputGroup className={touch.comfortable}>
                <InputGroupInput
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  aria-invalid={Boolean(errors.email)}
                  disabled={busy}
                />
              </InputGroup>
              <FieldError>{errors.email}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="password">{t("login.password")}</FieldLabel>
              <InputGroup className={touch.comfortable}>
                <InputGroupInput
                  id="password"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("login.passwordPlaceholder")}
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  disabled={busy}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={t(show ? "login.hide" : "login.show")}
                    disabled={busy}
                  >
                    {show ? (
                      <EyeOffIcon className="size-4" />
                    ) : (
                      <EyeIcon className="size-4" />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldError>{errors.password}</FieldError>
            </Field>
            <Button
              type="submit"
              className={`w-full ${touch.primary}`}
              loading={busy}
              loadingText={t("login.signing")}
            >
              {t("login.submit")}
            </Button>
          </form>
          <p className="mt-5 text-center text-xs text-muted-foreground">
            {t("login.demo")}
          </p>
        </div>
      </div>
    </main>
  );
}
