"use client"

import * as React from "react"
import { Spinner } from "@maharaja/ui/components/spinner"
import { cn } from "@maharaja/ui/lib/utils"

type InlineLoadingProps = React.ComponentProps<"span"> & {
  label?: React.ReactNode
}

function InlineLoading({ label = "Loading…", className, ...props }: InlineLoadingProps) {
  return (
    <span
      data-slot="inline-loading"
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)}
      {...props}
    >
      <Spinner className="size-3.5" />
      <span>{label}</span>
    </span>
  )
}

export { InlineLoading }
