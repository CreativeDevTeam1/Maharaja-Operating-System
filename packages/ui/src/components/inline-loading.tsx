"use client"

import * as React from "react"
import { Spinner } from "#components/spinner"
import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

type InlineLoadingProps = React.ComponentProps<"span"> & {
  label?: React.ReactNode
}

function InlineLoading({ label, className, ...props }: InlineLoadingProps) {
  const messages = useAccessibilityMessages()
  return (
    <span
      data-slot="inline-loading"
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)}
      {...props}
    >
      <Spinner aria-hidden="true" className="size-3.5 text-current" />
      <span>{label ?? messages.loading}</span>
    </span>
  )
}

export { InlineLoading }
