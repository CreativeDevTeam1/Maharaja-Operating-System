import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@maharaja/ui";

export type PageErrorProps = {
  /** Short message displayed in the error alert. */
  message: React.ReactNode;
  /** Optional title; defaults to no title and a single-line description. */
  title?: React.ReactNode;
};

/**
 * Full-page error state. Use when data fetching for the entire page fails
 * and there's no useful skeleton to show. For inline / field-level errors
 * use `FieldError` instead.
 */
export function PageError({ title, message }: PageErrorProps) {
  return (
    <div className="p-3 sm:p-4 lg:p-6">
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        {title ? <AlertTitle>{title}</AlertTitle> : null}
        <AlertDescription>{message}</AlertDescription>
      </Alert>
    </div>
  );
}
