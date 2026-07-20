"use client"

import * as React from "react"
import { AlertOctagonIcon, RefreshCwIcon } from "lucide-react"
import { Button } from "#components/button"
import { cn } from "#lib/utils"

type ErrorStateProps = React.ComponentProps<"div"> & {
  icon?: React.ElementType
  title?: React.ReactNode
  description?: React.ReactNode
  error?: Error | string | null
  onRetry?: () => void
  retryLabel?: React.ReactNode
  action?: React.ReactNode
}

function ErrorState({
  icon: Icon = AlertOctagonIcon,
  title = "Something went wrong",
  description,
  error,
  onRetry,
  retryLabel = "Try again",
  action,
  className,
  ...props
}: ErrorStateProps) {
  const errorText = typeof error === "string" ? error : error?.message

  return (
    <div
      data-slot="error-state"
      role="alert"
      className={cn(
        "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/[0.05] p-10 text-center",
        className,
      )}
      {...props}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <Icon className="size-5" />
      </span>
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {errorText && (
          <p className="mt-1 break-words font-mono text-[11px] text-danger-foreground dark:text-danger-foreground">{errorText}</p>
        )}
      </div>
      {(onRetry || action) && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RefreshCwIcon />
              {retryLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  )
}

export { ErrorState }
