import { AlertCircle } from "lucide-react";
import { localizeValidationMessage } from "@/lib";

export type FieldErrorProps = {
  message: string;
};

/**
 * Inline error displayed under a form field or beside a dialog body.
 *
 * Keep this for field-level errors only. For page-level failures use
 * `PageError`; for transient toasts use `notify.error` from `@maharaja/ui`.
 */
export function FieldError({ message }: FieldErrorProps) {
  const localizedMessage = localizeValidationMessage(message);

  return (
    <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
      <AlertCircle className="size-4 shrink-0" />
      {localizedMessage}
    </div>
  );
}
