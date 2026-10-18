"use client";

import * as React from "react";
import { isAuthError } from "../domain/errors";
import { useSession } from "../session/auth-session-provider";
import { validateLoginForm, type LoginFormErrors, type LoginFormValues } from "./login-form";

const initialValues: LoginFormValues = {
  email: "",
  password: "",
};

export function useLoginForm({ onSuccess }: { onSuccess: (role: string) => void }) {
  const { login } = useSession();
  const [values, setValues] = React.useState<LoginFormValues>(initialValues);
  const [errors, setErrors] = React.useState<LoginFormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const updateField = React.useCallback(
    (field: keyof LoginFormValues, value: string) => {
      setValues((current) => ({ ...current, [field]: value }));
      setErrors({});
    },
    [],
  );

  const submit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const nextErrors = validateLoginForm(values);
      if (Object.keys(nextErrors).length) {
        setErrors(nextErrors);
        return;
      }

      setIsSubmitting(true);
      setErrors({});

      try {
        const session = await login(values);
        onSuccess(session?.user?.role ?? "");
      } catch (error) {
        if (isAuthError(error) && error.code === "INVALID_CREDENTIALS") {
          setErrors({
            email: error.message,
            password: error.message,
          });
          return;
        }

        setErrors({
          form: isAuthError(error) ? error.message : "Unable to sign in. Try again.",
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [login, onSuccess, values],
  );

  return {
    values,
    errors,
    isSubmitting,
    updateField,
    submit,
  };
}
