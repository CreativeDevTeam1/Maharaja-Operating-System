import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { XIcon } from "lucide-react"

import { Button } from "#components/button"
import { cn } from "#lib/utils"

const dangerAlertClasses =
  "border-danger/30 bg-danger/[0.06] text-danger-foreground *:data-[slot=alert-description]:text-danger-foreground dark:text-danger-foreground"

const alertVariants = cva(
  "group/alert relative grid w-full grid-cols-[minmax(0,1fr)] items-start gap-x-2.5 gap-y-1 rounded-lg border px-4 py-3 text-start text-sm has-data-[slot=alert-dismiss]:pe-12 has-[>svg]:grid-cols-[auto_minmax(0,1fr)] [&>svg]:col-start-1 [&>svg]:row-span-2 [&>svg]:row-start-1 [&>svg]:mt-0.5 [&>svg]:shrink-0 [&>svg]:text-current [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-border bg-card text-card-foreground *:data-[slot=alert-description]:text-muted-foreground",
        info:
          "border-info/30 bg-info/[0.06] text-info-foreground *:data-[slot=alert-description]:text-info-foreground dark:text-info-foreground",
        success:
          "border-success/30 bg-success/[0.06] text-success-foreground *:data-[slot=alert-description]:text-success-foreground dark:text-success-foreground",
        warning:
          "border-warning/30 bg-warning/[0.06] text-warning-foreground *:data-[slot=alert-description]:text-warning-foreground dark:text-warning-foreground",
        danger: dangerAlertClasses,
        error: dangerAlertClasses,
        destructive: dangerAlertClasses,
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

type AlertVariant = NonNullable<VariantProps<typeof alertVariants>["variant"]>

type AlertProps = React.ComponentProps<"div"> &
  VariantProps<typeof alertVariants> & {
    /**
     * Renders the Design System dismiss control. The consumer remains in
     * control of removing the alert and restoring focus when appropriate.
     */
    onDismiss?: React.MouseEventHandler<HTMLButtonElement>
    /** Accessible name for the generated dismiss control. */
    dismissLabel?: string
  }

/**
 * Inline feedback for a notable application state.
 *
 * `role="alert"` is preserved as the default for backwards compatibility and
 * urgent updates. Use `role="status"` for advisory info/success messages that
 * should be announced politely, or omit the live-region role when the content
 * is already present at page load.
 */
function Alert({
  className,
  variant = "default",
  role = "alert",
  onDismiss,
  dismissLabel = "Dismiss alert",
  children,
  ...props
}: AlertProps) {
  return (
    <div
      data-slot="alert"
      data-variant={variant}
      role={role}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {children}
      {onDismiss ? (
        <AlertDismiss aria-label={dismissLabel} onClick={onDismiss} />
      ) : null}
    </div>
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "min-w-0 font-medium leading-snug group-has-[>svg]/alert:col-start-2 [&_a]:rounded-sm [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_a]:focus-visible:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "min-w-0 text-sm/relaxed group-has-[>svg]/alert:col-start-2 [&_a]:rounded-sm [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_a]:focus-visible:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-ring/50 [&_p:not(:last-child)]:mb-3",
        className,
      )}
      {...props}
    />
  )
}

/** Keeps actions in document flow so long labels never cover alert content. */
function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn(
        "col-start-1 mt-2 flex min-w-0 flex-wrap items-center justify-end gap-2 group-has-[>svg]/alert:col-start-2",
        className,
      )}
      {...props}
    />
  )
}

function AlertDismiss({
  className,
  "aria-label": ariaLabel = "Dismiss alert",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "variant" | "size" | "type">) {
  return (
    <Button
      data-slot="alert-dismiss"
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={ariaLabel}
      className={cn(
        "absolute top-2 end-2 text-current/70 hover:bg-current/10 hover:text-current focus-visible:border-current/30 focus-visible:ring-current/30",
        className,
      )}
      {...props}
    >
      <XIcon aria-hidden="true" />
    </Button>
  )
}

export {
  Alert,
  AlertTitle,
  AlertDescription,
  AlertAction,
  AlertDismiss,
  alertVariants,
}
export type { AlertProps, AlertVariant }
