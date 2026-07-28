"use client";

import * as React from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Spinner,
} from "@maharaja/ui";
import { FieldError } from "../feedback/field-error";

export type ConfirmDialogProps = {
  /** Controls visibility. */
  open: boolean;
  /** Called when the user dismisses or after a successful confirm. */
  onOpenChange(open: boolean): void;
  /** Title shown at the top of the dialog. */
  title: React.ReactNode;
  /** Description shown below the title. */
  description?: React.ReactNode;
  /** Optional custom body rendered between the description and the footer. */
  children?: React.ReactNode;
  /** Confirm button label. */
  confirmLabel: React.ReactNode;
  /** Cancel button label. */
  cancelLabel: React.ReactNode;
  /**
   * Async callback. The dialog shows a spinner while in flight, displays
   * thrown error messages via `FieldError`, and closes on success.
   */
  onConfirm(): Promise<void> | void;
  /**
   * Variant of the confirm button. Use `destructive` for delete/deactivate
   * actions; default for affirmative confirmations.
   */
  variant?: "default" | "destructive";
};

/**
 * Async-aware confirmation dialog with built-in loading and error handling.
 *
 * Use for destructive confirmations (deactivate SKU/Supplier), action
 * confirmations (mark resolved, retry push), and other "are you sure"
 * prompts. The async confirm callback owns the work; this component owns
 * the dialog state, error display, and spinner.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  variant = "default",
}: ConfirmDialogProps) {
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    if (submitting) return;
    if (!next) {
      setSubmitting(false);
      setError(null);
    }
    onOpenChange(next);
  }

  async function handleConfirm() {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children ? <div className="space-y-3">{children}</div> : null}
        {error ? <FieldError message={error} /> : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={submitting}>
              {cancelLabel}
            </Button>
          </DialogClose>
          <Button variant={variant} onClick={handleConfirm} disabled={submitting}>
            {submitting ? <Spinner className="me-1.5 size-3.5" /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
