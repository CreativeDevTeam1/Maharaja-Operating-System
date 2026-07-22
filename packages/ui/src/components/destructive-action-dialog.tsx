"use client"

import * as React from "react"
import { TriangleAlertIcon } from "lucide-react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog"
import { Button } from "./button"
import { Separator } from "./separator"
import { Spinner } from "./spinner"

export type DestructiveActionDialogProps = {
  trigger?: React.ReactElement
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  title: React.ReactNode
  description: React.ReactNode
  consequence?: React.ReactNode
  cancelLabel: React.ReactNode
  confirmLabel: React.ReactNode
  pendingLabel?: React.ReactNode
  fallbackErrorMessage: string
  onConfirm: () => Promise<void> | void
  icon?: React.ReactNode
  dir?: "ltr" | "rtl"
}

export type DestructiveActionConfirmation = Omit<
  DestructiveActionDialogProps,
  "trigger" | "open" | "defaultOpen" | "onOpenChange" | "onConfirm"
>

/**
 * Standard async confirmation pattern for destructive operations.
 *
 * Built on the shared Alert Dialog primitive so cancellation receives initial
 * focus, keyboard focus remains trapped, and focus returns to the trigger when
 * the operation is cancelled. The dialog closes only after a successful
 * confirmation and keeps failures visible in an assertive live region.
 */
function DestructiveActionDialog({
  trigger,
  open,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  consequence,
  cancelLabel,
  confirmLabel,
  pendingLabel,
  fallbackErrorMessage,
  onConfirm,
  icon,
  dir,
}: DestructiveActionDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const isControlled = open !== undefined
  const dialogOpen = isControlled ? open : uncontrolledOpen

  function updateOpen(nextOpen: boolean) {
    if (submitting && !nextOpen) return
    if (!nextOpen) setError(null)
    if (!isControlled) setUncontrolledOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  async function handleConfirm(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await onConfirm()
      setSubmitting(false)
      if (!isControlled) setUncontrolledOpen(false)
      onOpenChange?.(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fallbackErrorMessage)
      setSubmitting(false)
    }
  }

  return (
    <AlertDialog open={dialogOpen} onOpenChange={updateOpen}>
      {trigger ? <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger> : null}
      <AlertDialogContent dir={dir}>
        <AlertDialogHeader>
          <AlertDialogMedia className="size-10 rounded-lg bg-danger/10 text-danger-foreground">
            {icon ?? <TriangleAlertIcon className="size-5" aria-hidden="true" />}
          </AlertDialogMedia>
          <div className="flex min-w-0 flex-col gap-1">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="block">{description}</span>
              {consequence ? <span className="mt-2 block font-medium text-foreground">{consequence}</span> : null}
            </AlertDialogDescription>
          </div>
        </AlertDialogHeader>
        {error ? <p role="alert" className="text-sm text-danger-foreground">{error}</p> : null}
        <Separator />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>{cancelLabel}</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            aria-busy={submitting || undefined}
            onClick={handleConfirm}
          >
            {submitting ? <Spinner className="size-3.5" aria-hidden="true" /> : null}
            {submitting ? pendingLabel ?? confirmLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export { DestructiveActionDialog }
